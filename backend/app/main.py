import logging
import os

from fastapi import FastAPI, Depends, HTTPException, Response, Request, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session

from . import models, state_io, tsp_market
from .auth import (
    hash_passphrase, verify_passphrase, create_session_cookie, require_session,
    SESSION_COOKIE, SESSION_MAX_AGE,
)
from .database import Base, engine, get_db, SessionLocal

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("aureon")

app = FastAPI(title="Aureon Finance OS API", version=state_io.APP_VERSION)

ALLOWED_ORIGINS = os.environ.get("AUREON_CORS_ORIGINS") or os.environ.get("WEALTHPATH_CORS_ORIGINS", "")
if ALLOWED_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[o.strip() for o in ALLOWED_ORIGINS.split(",") if o.strip()],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


# Placeholder values shipped in docker-compose.yml / .env.example. If either is
# still in use, the deployment is running on well-known secrets: warn loudly at
# startup and expose a boolean on /api/health so the frontend can show a
# persistent warning pill. The flag reveals nothing an attacker couldn't already
# guess (the placeholders are public in this repo).
_PLACEHOLDER_SECRET = "change-this-to-a-long-random-string"
_PLACEHOLDER_PASSPHRASE = "change-this-before-first-login"


ROLES = {
    "admin": "Admin",
    "power_user": "Power User",
    "basic_user": "Basic User",
    "view_only": "View-Only",
}
WRITE_ROLES = {"admin", "power_user", "basic_user"}
ADMIN_ROLES = {"admin"}


def normalize_username(username: str) -> str:
    return (username or "").strip().lower() or "owner"


def role_label(role: str) -> str:
    return ROLES.get(role or "", "Basic User")


def user_payload(user: models.User) -> dict:
    return {
        "id": user.id,
        "name": user.name,
        "username": user.username,
        "role": user.role,
        "roleLabel": role_label(user.role),
        "isActive": bool(user.is_active),
        "createdAt": user.created_at.isoformat() if user.created_at else "",
        "lastLoginAt": user.last_login_at.isoformat() if user.last_login_at else "",
    }


def migrate_user_table():
    # create_all does not alter existing SQLite tables. These additive columns
    # let v0.7/v0.8 single-passphrase deployments upgrade in place to RBAC.
    with engine.begin() as conn:
        rows = conn.exec_driver_sql("PRAGMA table_info(users)").fetchall()
        existing = {row[1] for row in rows}
        additions = {
            "username": "ALTER TABLE users ADD COLUMN username VARCHAR DEFAULT 'owner' NOT NULL",
            "role": "ALTER TABLE users ADD COLUMN role VARCHAR DEFAULT 'admin' NOT NULL",
            "is_active": "ALTER TABLE users ADD COLUMN is_active BOOLEAN DEFAULT 1",
            "updated_at": "ALTER TABLE users ADD COLUMN updated_at DATETIME",
            "last_login_at": "ALTER TABLE users ADD COLUMN last_login_at DATETIME",
        }
        for col, ddl in additions.items():
            if col not in existing:
                conn.exec_driver_sql(ddl)
        conn.exec_driver_sql("UPDATE users SET username = lower(coalesce(nullif(username, ''), 'owner'))")
        conn.exec_driver_sql("UPDATE users SET role = coalesce(nullif(role, ''), 'admin')")
        conn.exec_driver_sql("UPDATE users SET is_active = 1 WHERE is_active IS NULL")


def using_default_secrets() -> bool:
    key = os.environ.get("AUREON_SECRET_KEY") or os.environ.get("WEALTHPATH_SECRET_KEY", "")
    passphrase = os.environ.get("AUREON_DEFAULT_PASSPHRASE") or os.environ.get("WEALTHPATH_DEFAULT_PASSPHRASE", "")
    return (not key or key == _PLACEHOLDER_SECRET
            or passphrase in ("", "wealthpath", "aureon", _PLACEHOLDER_PASSPHRASE))


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    migrate_user_table()
    if using_default_secrets():
        logger.warning(
            "SECURITY: AUREON_SECRET_KEY and/or AUREON_DEFAULT_PASSPHRASE "
            "are unset or still placeholder values. Set real values (see .env.example) "
            "before using this deployment with real household data."
        )
    db = SessionLocal()
    try:
        tsp_market.ensure_default_market_events(db)
        # First-run bootstrap: if there is no household yet, create one with a
        # default passphrase so the app is usable immediately after deploy.
        # The setup screen on first login prompts to change it.
        if db.query(models.Household).count() == 0:
            hh = models.Household(name="My Household")
            db.add(hh)
            db.flush()
            default_pass = os.environ.get("AUREON_DEFAULT_PASSPHRASE") or os.environ.get("WEALTHPATH_DEFAULT_PASSPHRASE", "aureon")
            user = models.User(household_id=hh.id, name="Owner", username="owner", role="admin", is_active=True, passphrase_hash=hash_passphrase(default_pass))
            db.add(user)
            db.commit()
            logger.info("Bootstrapped a new household. Default passphrase set from "
                        "AUREON_DEFAULT_PASSPHRASE (or 'aureon' if unset) -- change it after first login.")
    finally:
        db.close()


@app.get("/api/health")
def health():
    return {"status": "ok", "version": state_io.APP_VERSION, "defaultSecrets": using_default_secrets()}


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------
class LoginRequest(BaseModel):
    username: str = "owner"
    passphrase: str


class ChangePassphraseRequest(BaseModel):
    current_passphrase: str
    new_passphrase: str



class CreateUserRequest(BaseModel):
    name: str
    username: str
    role: str = "basic_user"
    passphrase: str


class UpdateUserRequest(BaseModel):
    name: str | None = None
    username: str | None = None
    role: str | None = None
    is_active: bool | None = None
    passphrase: str | None = None


def current_user(session, db: Session) -> models.User:
    user = db.get(models.User, session["user_id"])
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User is inactive or missing")
    return user


def require_role(user: models.User, allowed: set[str]):
    if user.role not in allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Your role is not allowed to perform this action")


@app.post("/api/login")
def login(body: LoginRequest, response: Response, db: Session = Depends(get_db)):
    username = normalize_username(body.username)
    user = db.query(models.User).filter(models.User.username == username).first()
    # Backward compatibility for one-user upgrades: if no username is supplied
    # and only one active user exists, allow the passphrase-only login path.
    if not user and username == "owner":
        users = db.query(models.User).filter(models.User.is_active == True).all()  # noqa: E712
        if len(users) == 1:
            user = users[0]
    if not user or not user.is_active or not verify_passphrase(body.passphrase, user.passphrase_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect username or passphrase")
    user.last_login_at = models.now_utc()
    db.commit()
    token = create_session_cookie(user.household_id, user.id)
    response.set_cookie(
        SESSION_COOKIE, token, max_age=SESSION_MAX_AGE, httponly=True, samesite="lax",
        # Opt-in for TLS deployments (reverse proxy terminating HTTPS). Off by
        # default because a plain-HTTP LAN deploy would silently drop the cookie.
        secure=(os.environ.get("AUREON_COOKIE_SECURE") or os.environ.get("WEALTHPATH_COOKIE_SECURE", "")).lower() in ("1", "true", "yes"),
    )
    return {"ok": True, "householdId": user.household_id, "user": user_payload(user)}


@app.post("/api/logout")
def logout(response: Response):
    response.delete_cookie(SESSION_COOKIE)
    return {"ok": True}


@app.get("/api/session")
def session_check(session=Depends(require_session), db: Session = Depends(get_db)):
    user = current_user(session, db)
    return {"ok": True, "householdId": session["household_id"], "user": user_payload(user)}


@app.post("/api/change-passphrase")
def change_passphrase(body: ChangePassphraseRequest, session=Depends(require_session), db: Session = Depends(get_db)):
    user = current_user(session, db)
    if not verify_passphrase(body.current_passphrase, user.passphrase_hash):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Current passphrase is incorrect")
    if len(body.new_passphrase) < 6:
        raise HTTPException(status_code=400, detail="New passphrase must be at least 6 characters")
    user.passphrase_hash = hash_passphrase(body.new_passphrase)
    db.commit()
    return {"ok": True}



# ---------------------------------------------------------------------------
# Users / RBAC
# ---------------------------------------------------------------------------
@app.get("/api/users")
def list_users(session=Depends(require_session), db: Session = Depends(get_db)):
    user = current_user(session, db)
    require_role(user, ADMIN_ROLES)
    users = db.query(models.User).filter(models.User.household_id == user.household_id).order_by(models.User.created_at.asc()).all()
    return {"users": [user_payload(u) for u in users]}


@app.post("/api/users")
def create_user(body: CreateUserRequest, session=Depends(require_session), db: Session = Depends(get_db)):
    admin = current_user(session, db)
    require_role(admin, ADMIN_ROLES)
    username = normalize_username(body.username)
    if body.role not in ROLES:
        raise HTTPException(status_code=400, detail="Invalid role")
    if len(body.passphrase or "") < 6:
        raise HTTPException(status_code=400, detail="Passphrase must be at least 6 characters")
    if db.query(models.User).filter(models.User.household_id == admin.household_id, models.User.username == username).first():
        raise HTTPException(status_code=400, detail="Username already exists")
    user = models.User(
        household_id=admin.household_id,
        name=(body.name or username).strip() or username,
        username=username,
        role=body.role,
        is_active=True,
        passphrase_hash=hash_passphrase(body.passphrase),
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"ok": True, "user": user_payload(user)}


@app.put("/api/users/{user_id}")
def update_user(user_id: str, body: UpdateUserRequest, session=Depends(require_session), db: Session = Depends(get_db)):
    admin = current_user(session, db)
    require_role(admin, ADMIN_ROLES)
    target = db.get(models.User, user_id)
    if not target or target.household_id != admin.household_id:
        raise HTTPException(status_code=404, detail="User not found")
    if body.username is not None:
        username = normalize_username(body.username)
        existing = db.query(models.User).filter(models.User.household_id == admin.household_id, models.User.username == username, models.User.id != target.id).first()
        if existing:
            raise HTTPException(status_code=400, detail="Username already exists")
        target.username = username
    if body.name is not None:
        target.name = (body.name or target.username).strip() or target.username
    if body.role is not None:
        if body.role not in ROLES:
            raise HTTPException(status_code=400, detail="Invalid role")
        # Prevent demoting the last active admin.
        if target.role == "admin" and body.role != "admin":
            active_admins = db.query(models.User).filter(models.User.household_id == admin.household_id, models.User.role == "admin", models.User.is_active == True).count()  # noqa: E712
            if active_admins <= 1:
                raise HTTPException(status_code=400, detail="At least one active Admin is required")
        target.role = body.role
    if body.is_active is not None:
        if target.id == admin.id and body.is_active is False:
            raise HTTPException(status_code=400, detail="You cannot deactivate your own account")
        if target.role == "admin" and body.is_active is False:
            active_admins = db.query(models.User).filter(models.User.household_id == admin.household_id, models.User.role == "admin", models.User.is_active == True).count()  # noqa: E712
            if active_admins <= 1:
                raise HTTPException(status_code=400, detail="At least one active Admin is required")
        target.is_active = body.is_active
    if body.passphrase:
        if len(body.passphrase) < 6:
            raise HTTPException(status_code=400, detail="Passphrase must be at least 6 characters")
        target.passphrase_hash = hash_passphrase(body.passphrase)
    db.commit()
    db.refresh(target)
    return {"ok": True, "user": user_payload(target)}


@app.delete("/api/users/{user_id}")
def delete_user(user_id: str, session=Depends(require_session), db: Session = Depends(get_db)):
    admin = current_user(session, db)
    require_role(admin, ADMIN_ROLES)
    target = db.get(models.User, user_id)
    if not target or target.household_id != admin.household_id:
        raise HTTPException(status_code=404, detail="User not found")
    if target.id == admin.id:
        raise HTTPException(status_code=400, detail="You cannot delete your own account")
    if target.role == "admin" and target.is_active:
        active_admins = db.query(models.User).filter(models.User.household_id == admin.household_id, models.User.role == "admin", models.User.is_active == True).count()  # noqa: E712
        if active_admins <= 1:
            raise HTTPException(status_code=400, detail="At least one active Admin is required")
    db.delete(target)
    db.commit()
    return {"ok": True}


# ---------------------------------------------------------------------------
# Full-state read/write -- the entire frontend's persistence contract
# ---------------------------------------------------------------------------
@app.get("/api/state")
def get_state(session=Depends(require_session), db: Session = Depends(get_db)):
    return state_io.read_full_state(db, session["household_id"])


@app.put("/api/state")
async def put_state(request: Request, session=Depends(require_session), db: Session = Depends(get_db)):
    user = current_user(session, db)
    require_role(user, WRITE_ROLES)
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Body must be valid JSON")
    if not isinstance(payload, dict):
        raise HTTPException(status_code=400, detail="State payload must be a JSON object")
    # Cheap referential pre-check with a clear message (SQLite would also reject
    # this, but with a less actionable IntegrityError string).
    asset_ids = {a.get("id") for a in (payload.get("assets") or []) if isinstance(a, dict)}
    for d in (payload.get("debts") or []):
        ref = isinstance(d, dict) and d.get("securedByAssetId")
        if ref and ref not in asset_ids:
            raise HTTPException(
                status_code=400,
                detail=f"Debt '{(d.get('name') or d.get('id') or '?')}' references a missing asset ({ref}). "
                       "Re-select 'Secured By Asset' on the Debt Accounts tab.",
            )
    try:
        state_io.write_full_state(db, session["household_id"], payload)
    except Exception as exc:
        db.rollback()
        logger.exception("Failed to write state")
        raise HTTPException(status_code=400, detail=f"Could not save: {exc}")
    return {"ok": True}


# ---------------------------------------------------------------------------
# TSP market data (Phase 2)
# ---------------------------------------------------------------------------
class TspImportRequest(BaseModel):
    csv: str


@app.post("/api/tsp-market/import")
def import_tsp_market(body: TspImportRequest, session=Depends(require_session), db: Session = Depends(get_db)):
    try:
        imported = tsp_market.import_tsp_prices(db, body.csv)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Could not parse CSV: {exc}")
    return {"ok": True, "imported": imported}


@app.get("/api/tsp-market")
def get_tsp_market(session=Depends(require_session), db: Session = Depends(get_db)):
    return {
        "funds": tsp_market.get_tsp_prices(db),
        "events": tsp_market.get_market_events(db),
    }
