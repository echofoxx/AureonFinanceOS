import hashlib
import hmac
import os
import secrets

from fastapi import Cookie, HTTPException, status
from itsdangerous import URLSafeTimedSerializer, BadSignature, SignatureExpired

SECRET_KEY = os.environ.get("AUREON_SECRET_KEY") or os.environ.get("WEALTHPATH_SECRET_KEY")
if not SECRET_KEY:
    # Falls back to a random key generated at process start. This is fine for a
    # single always-on container (sessions just reset on restart/redeploy), but
    # for a stable login across restarts, set AUREON_SECRET_KEY explicitly
    # in the environment (see docker-compose.yml).
    SECRET_KEY = secrets.token_hex(32)

SESSION_COOKIE = "aureon_session"
SESSION_MAX_AGE = 60 * 60 * 24 * 30  # 30 days

_serializer = URLSafeTimedSerializer(SECRET_KEY, salt="aureon-session")


def hash_passphrase(passphrase: str, salt: str = None) -> str:
    salt = salt or secrets.token_hex(16)
    digest = hashlib.pbkdf2_hmac("sha256", passphrase.encode("utf-8"), salt.encode("utf-8"), 200_000)
    return f"{salt}${digest.hex()}"


def verify_passphrase(passphrase: str, stored_hash: str) -> bool:
    try:
        salt, expected = stored_hash.split("$", 1)
    except ValueError:
        return False
    candidate = hash_passphrase(passphrase, salt).split("$", 1)[1]
    return hmac.compare_digest(candidate, expected)


def create_session_cookie(household_id: str, user_id: str) -> str:
    return _serializer.dumps({"household_id": household_id, "user_id": user_id})


def read_session_cookie(token: str):
    try:
        return _serializer.loads(token, max_age=SESSION_MAX_AGE)
    except (BadSignature, SignatureExpired):
        return None


def require_session(aureon_session: str = Cookie(default=None), wealthpath_session: str = Cookie(default=None)):
    token = aureon_session or wealthpath_session
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Not logged in")
    data = read_session_cookie(token)
    if not data:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session expired or invalid")
    return data
