from datetime import datetime, timezone

from sqlalchemy.orm import Session

from . import models
from .crypto import encrypt_value, decrypt_value

APP_VERSION = "0.9.2-cashflow-reconciliation"


def _iso(dt):
    if dt is None:
        return ""
    if isinstance(dt, str):
        return dt
    return dt.replace(tzinfo=timezone.utc).isoformat() if dt.tzinfo is None else dt.isoformat()


def _num(v, default=0):
    try:
        if v is None:
            return default
        return v
    except Exception:
        return default


# ---------------------------------------------------------------------------
# Assemble the full state JSON (GET /api/state) from normalized tables.
# The shape returned here matches the in-memory `state` object the frontend
# already builds from localStorage, so no rendering code needs to change --
# only where the data is fetched from.
# ---------------------------------------------------------------------------
def read_full_state(db: Session, household_id: str) -> dict:
    profile = db.get(models.Profile, household_id)
    tsp = db.get(models.TspSettings, household_id)
    credit_report = db.get(models.CreditReportInfo, household_id)
    ai_settings = db.get(models.AiSettingsRow, household_id)

    def q(model):
        return db.query(model).filter(model.household_id == household_id).all()

    state = {
        "version": APP_VERSION,
        "profile": {
            "userName": profile.user_name if profile else "",
            "householdName": profile.household_name if profile else "",
            "asOfDate": profile.as_of_date if profile else "",
            "dateOfBirth": profile.date_of_birth if profile else "",
            "plannedRetirementAge": profile.planned_retirement_age if profile else 67,
            "currentAge": profile.current_age if profile else 47,
            "notes": profile.notes if profile else "",
        },
        "tsp": {
            "planName": tsp.plan_name if tsp else "",
            "currentBalance": tsp.current_balance if tsp else 0,
            "targetGoal": tsp.target_goal if tsp else 1_000_000,
            "salary": tsp.salary if tsp else 0,
            "employeeContributionAnnual": tsp.employee_contribution_annual if tsp else 0,
            "catchUpAnnual": tsp.catch_up_annual if tsp else 0,
            "agencyMatchPercent": tsp.agency_match_percent if tsp else 0.05,
            "projectionEndAge": tsp.projection_end_age if tsp else 67,
            "inflationRate": tsp.inflation_rate if tsp else 0.025,
            "salaryGrowthRate": tsp.salary_growth_rate if tsp else 0.02,
            "payPeriods": tsp.pay_periods if tsp else 26,
            "returns": {
                "conservative": tsp.return_conservative if tsp else 0.06,
                "moderate": tsp.return_moderate if tsp else 0.08,
                "aggressive": tsp.return_aggressive if tsp else 0.10,
            },
        },
        "incomeStreams": [{
            "id": r.id, "name": r.name, "type": r.type, "netMonthly": r.net_monthly,
            "grossMonthly": r.gross_monthly, "reliability": r.reliability,
            "createdAt": _iso(r.created_at), "updatedAt": _iso(r.updated_at),
        } for r in q(models.IncomeStream)],
        "bills": [{
            "id": r.id, "name": r.name, "category": r.category, "amount": r.amount,
            "dueDay": r.due_day, "frequency": r.frequency, "essential": r.essential,
            "autopay": r.autopay, "lastReviewed": r.last_reviewed,
            "createdAt": _iso(r.created_at), "updatedAt": _iso(r.updated_at),
        } for r in q(models.Bill)],
        "budgetCategories": [{
            "id": r.id, "name": r.name, "type": r.type, "limit": r.spend_limit, "spent": r.spent,
            "createdAt": _iso(r.created_at), "updatedAt": _iso(r.updated_at),
        } for r in q(models.BudgetCategory)],
        "transactions": [{
            "id": r.id, "date": r.date, "merchant": r.merchant, "normalizedMerchant": r.normalized_merchant,
            "account": r.account, "category": r.category, "type": r.type, "amount": r.amount,
            "status": r.status, "notes": r.notes, "source": r.source,
            "createdAt": _iso(r.created_at), "updatedAt": _iso(r.updated_at),
        } for r in q(models.Transaction)],
        "discretionaryFunds": [{
            "id": r.id, "name": r.name, "allocation": r.allocation, "used": r.used, "purpose": r.purpose,
            "createdAt": _iso(r.created_at), "updatedAt": _iso(r.updated_at),
        } for r in q(models.DiscretionaryFund)],
        "assets": [{
            "id": r.id, "name": r.name, "category": r.category, "value": r.value,
            "growthRate": r.growth_rate, "liquid": r.liquid, "locked": r.locked,
            "syncSource": r.sync_source,
            "createdAt": _iso(r.created_at), "updatedAt": _iso(r.updated_at),
        } for r in q(models.Asset)],
        "debts": [{
            "id": r.id, "name": r.name, "type": r.type, "balance": r.balance, "apr": r.apr,
            "minimumPayment": r.minimum_payment, "securedByAssetId": r.secured_by_asset_id or "",
            "createdAt": _iso(r.created_at), "updatedAt": _iso(r.updated_at),
        } for r in q(models.Debt)],
        "largePurchases": [{
            "id": r.id, "name": r.name, "cost": r.cost, "saved": r.saved,
            "targetDate": r.target_date, "priority": r.priority,
            "createdAt": _iso(r.created_at), "updatedAt": _iso(r.updated_at),
        } for r in q(models.LargePurchase)],
        "allocation": [{
            "id": r.id, "fund": r.fund, "current": r.current_pct, "target": r.target_pct,
            "createdAt": _iso(r.created_at), "updatedAt": _iso(r.updated_at),
        } for r in q(models.AllocationRow)],
        "creditAccounts": [{
            "id": r.id, "creditor": r.creditor, "accountType": r.account_type, "balance": r.balance,
            "creditLimit": r.credit_limit, "apr": r.apr, "minimumPayment": r.minimum_payment,
            "status": r.status, "openedDate": r.opened_date,
            "createdAt": _iso(r.created_at), "updatedAt": _iso(r.updated_at),
        } for r in q(models.CreditAccount)],
        "creditReport": {
            "bureau": credit_report.bureau if credit_report else "",
            "score": credit_report.score if credit_report else 0,
            "reportDate": credit_report.report_date if credit_report else "",
        },
        "aiSettings": {
            "provider": ai_settings.provider if ai_settings else "local",
            "baseUrl": ai_settings.base_url if ai_settings else "",
            "model": ai_settings.model if ai_settings else "",
            "apiKey": decrypt_value(ai_settings.api_key_encrypted) if ai_settings else "",
            "temperature": ai_settings.temperature if ai_settings else 0.3,
        },
        "auditLog": [{
            "ts": _iso(r.ts), "section": r.section, "action": r.action, "count": r.count, "note": r.note,
        } for r in db.query(models.AuditLogEntry).filter(
            models.AuditLogEntry.household_id == household_id
        ).order_by(models.AuditLogEntry.ts.desc()).limit(150)],
        "netWorthHistory": [{
            "month": r.month, "netWorth": r.net_worth, "ts": _iso(r.ts),
        } for r in db.query(models.NetWorthSnapshot).filter(
            models.NetWorthSnapshot.household_id == household_id
        ).order_by(models.NetWorthSnapshot.month.asc())],
        "scenarioBoard": [{
            "instanceId": r.instance_id, "id": r.lever_id, "label": r.label,
            "monthlyDelta": r.monthly_delta, "category": r.category, "detail": r.detail,
            "tspDelta": r.tsp_delta, "targetDebtId": r.target_debt_id,
            "targetPurchaseId": r.target_purchase_id, "delayMonths": r.delay_months,
        } for r in q(models.ScenarioBoardItem)],
        "savedScenarios": [{
            "id": r.id, "name": r.name, "savedAt": _iso(r.saved_at),
            "levers": __import__("json").loads(r.levers_json or "[]"),
            "totalDelta": r.total_delta, "scenarioSurplus": r.scenario_surplus,
            "tspGoalYear": r.tsp_goal_year,
        } for r in db.query(models.SavedScenario).filter(
            models.SavedScenario.household_id == household_id
        ).order_by(models.SavedScenario.saved_at.desc())],
        "recommendationActions": {
            r.recommendation_id: {
                "status": r.status, "at": _iso(r.at), "title": r.title, "category": r.category,
            } for r in db.query(models.RecommendationAction).filter(
                models.RecommendationAction.household_id == household_id
            )
        },
        "recommendationHistory": [{
            "id": r.recommendation_id, "status": r.status, "at": _iso(r.at),
            "title": r.title, "category": r.category,
        } for r in db.query(models.RecommendationHistory).filter(
            models.RecommendationHistory.household_id == household_id
        ).order_by(models.RecommendationHistory.at.desc()).limit(50)],
    }
    return state


# ---------------------------------------------------------------------------
# Replace all rows for a household from a full state payload (PUT /api/state).
# The frontend always sends the complete current state (same contract as the
# old saveState()-to-localStorage call), so this does a transactional
# delete-and-reinsert per section rather than diffing -- simpler and safe for
# a single-household dataset of this size. Assets are written before debts so
# the secured_by_asset_id foreign key always has a valid target to point at.
# ---------------------------------------------------------------------------
def write_full_state(db: Session, household_id: str, payload: dict):
    import json as _json

    profile = payload.get("profile", {}) or {}
    p = db.get(models.Profile, household_id) or models.Profile(household_id=household_id)
    p.user_name = profile.get("userName", "")
    p.household_name = profile.get("householdName", "")
    p.as_of_date = profile.get("asOfDate", "")
    p.date_of_birth = profile.get("dateOfBirth", "")
    p.planned_retirement_age = int(profile.get("plannedRetirementAge") or 67)
    p.current_age = int(profile.get("currentAge") or 47)
    p.notes = profile.get("notes", "")
    db.merge(p)

    tsp = payload.get("tsp", {}) or {}
    returns = tsp.get("returns", {}) or {}
    t = db.get(models.TspSettings, household_id) or models.TspSettings(household_id=household_id)
    t.plan_name = tsp.get("planName", "")
    t.current_balance = float(tsp.get("currentBalance") or 0)
    t.target_goal = float(tsp.get("targetGoal") or 1_000_000)
    t.salary = float(tsp.get("salary") or 0)
    t.employee_contribution_annual = float(tsp.get("employeeContributionAnnual") or 0)
    t.catch_up_annual = float(tsp.get("catchUpAnnual") or 0)
    t.agency_match_percent = float(tsp.get("agencyMatchPercent") or 0.05)
    t.projection_end_age = int(tsp.get("projectionEndAge") or 67)
    t.inflation_rate = float(tsp.get("inflationRate") or 0.025)
    t.salary_growth_rate = float(tsp.get("salaryGrowthRate") or 0.02)
    t.pay_periods = int(tsp.get("payPeriods") or 26)
    t.return_conservative = float(returns.get("conservative") or 0.06)
    t.return_moderate = float(returns.get("moderate") or 0.08)
    t.return_aggressive = float(returns.get("aggressive") or 0.10)
    db.merge(t)

    cr = payload.get("creditReport", {}) or {}
    c = db.get(models.CreditReportInfo, household_id) or models.CreditReportInfo(household_id=household_id)
    c.bureau = cr.get("bureau", "")
    c.score = int(cr.get("score") or 0)
    c.report_date = cr.get("reportDate", "")
    db.merge(c)

    ai = payload.get("aiSettings", {}) or {}
    a = db.get(models.AiSettingsRow, household_id) or models.AiSettingsRow(household_id=household_id)
    a.provider = ai.get("provider", "local")
    a.base_url = ai.get("baseUrl", "")
    a.model = ai.get("model", "")
    a.api_key_encrypted = encrypt_value(ai.get("apiKey", ""))
    a.temperature = float(ai.get("temperature") or 0.3)
    db.merge(a)

    def replace(model, rows):
        db.query(model).filter(model.household_id == household_id).delete()
        db.flush()
        for row in rows:
            db.add(row)
        db.flush()

    def delete_section(model):
        db.query(model).filter(model.household_id == household_id).delete()
        db.flush()

    def insert_section(rows):
        for row in rows:
            db.add(row)
        db.flush()

    replace(models.IncomeStream, [
        models.IncomeStream(
            id=r.get("id"), household_id=household_id, name=r.get("name", ""), type=r.get("type", ""),
            net_monthly=float(r.get("netMonthly") or 0), gross_monthly=float(r.get("grossMonthly") or 0),
            reliability=float(r.get("reliability") or 100),
        ) for r in payload.get("incomeStreams", []) or []
    ])

    replace(models.Bill, [
        models.Bill(
            id=r.get("id"), household_id=household_id, name=r.get("name", ""), category=r.get("category", ""),
            amount=float(r.get("amount") or 0), due_day=int(r.get("dueDay") or 1),
            frequency=r.get("frequency", "Monthly"), essential=bool(r.get("essential", True)),
            autopay=bool(r.get("autopay", False)), last_reviewed=r.get("lastReviewed", ""),
        ) for r in payload.get("bills", []) or []
    ])

    replace(models.BudgetCategory, [
        models.BudgetCategory(
            id=r.get("id"), household_id=household_id, name=r.get("name", ""), type=r.get("type", ""),
            spend_limit=float(r.get("limit") or 0), spent=float(r.get("spent") or 0),
        ) for r in payload.get("budgetCategories", []) or []
    ])

    replace(models.Transaction, [
        models.Transaction(
            id=r.get("id"), household_id=household_id, date=r.get("date", ""),
            merchant=r.get("merchant", ""), normalized_merchant=r.get("normalizedMerchant", ""),
            account=r.get("account", ""), category=r.get("category", ""), type=r.get("type", "Expense"),
            amount=float(r.get("amount") or 0), status=r.get("status", "Posted"),
            notes=r.get("notes", ""), source=r.get("source", "Manual"),
        ) for r in payload.get("transactions", []) or []
    ])

    replace(models.DiscretionaryFund, [
        models.DiscretionaryFund(
            id=r.get("id"), household_id=household_id, name=r.get("name", ""),
            allocation=float(r.get("allocation") or 0), used=float(r.get("used") or 0),
            purpose=r.get("purpose", ""),
        ) for r in payload.get("discretionaryFunds", []) or []
    ])

    replace(models.LargePurchase, [
        models.LargePurchase(
            id=r.get("id"), household_id=household_id, name=r.get("name", ""),
            cost=float(r.get("cost") or 0), saved=float(r.get("saved") or 0),
            target_date=r.get("targetDate", ""), priority=r.get("priority", "Medium"),
        ) for r in payload.get("largePurchases", []) or []
    ])

    replace(models.AllocationRow, [
        models.AllocationRow(
            id=r.get("id"), household_id=household_id, fund=r.get("fund", ""),
            current_pct=float(r.get("current") or 0), target_pct=float(r.get("target") or 0),
        ) for r in payload.get("allocation", []) or []
    ])

    replace(models.CreditAccount, [
        models.CreditAccount(
            id=r.get("id"), household_id=household_id, creditor=r.get("creditor", ""),
            account_type=r.get("accountType", ""), balance=float(r.get("balance") or 0),
            credit_limit=float(r.get("creditLimit") or 0), apr=float(r.get("apr") or 0),
            minimum_payment=float(r.get("minimumPayment") or 0), status=r.get("status", "Open"),
            opened_date=r.get("openedDate", ""),
        ) for r in payload.get("creditAccounts", []) or []
    ])

    # Assets before debts: debts.secured_by_asset_id is an immediate (non-deferrable)
    # foreign key in SQLite, so the referenced asset row must already exist when
    # a debt is inserted -- and, symmetrically, old debt rows must be cleared
    # before their old asset rows are deleted on a re-save.
    delete_section(models.Debt)
    delete_section(models.Asset)
    insert_section([
        models.Asset(
            id=r.get("id"), household_id=household_id, name=r.get("name", ""), category=r.get("category", ""),
            value=float(r.get("value") or 0), growth_rate=float(r.get("growthRate") or 0),
            liquid=bool(r.get("liquid", False)), locked=bool(r.get("locked", False)),
            sync_source=r.get("syncSource", ""),
        ) for r in payload.get("assets", []) or []
    ])
    insert_section([
        models.Debt(
            id=r.get("id"), household_id=household_id, name=r.get("name", ""), type=r.get("type", ""),
            balance=float(r.get("balance") or 0), apr=float(r.get("apr") or 0),
            minimum_payment=float(r.get("minimumPayment") or 0),
            secured_by_asset_id=(r.get("securedByAssetId") or None),
        ) for r in payload.get("debts", []) or []
    ])

    replace(models.ScenarioBoardItem, [
        models.ScenarioBoardItem(
            household_id=household_id, instance_id=r.get("instanceId", ""), lever_id=r.get("id", ""),
            label=r.get("label", ""), monthly_delta=float(r.get("monthlyDelta") or 0),
            category=r.get("category", ""), detail=r.get("detail", ""),
            tsp_delta=float(r.get("tspDelta") or 0), target_debt_id=r.get("targetDebtId", ""),
            target_purchase_id=r.get("targetPurchaseId", ""), delay_months=int(r.get("delayMonths") or 0),
        ) for r in payload.get("scenarioBoard", []) or []
    ])

    replace(models.SavedScenario, [
        models.SavedScenario(
            id=r.get("id"), household_id=household_id, name=r.get("name", ""),
            levers_json=_json.dumps(r.get("levers", [])),
            total_delta=float(r.get("totalDelta") or 0), scenario_surplus=float(r.get("scenarioSurplus") or 0),
            tsp_goal_year=r.get("tspGoalYear"),
        ) for r in payload.get("savedScenarios", []) or []
    ])

    actions = payload.get("recommendationActions", {}) or {}
    replace(models.RecommendationAction, [
        models.RecommendationAction(
            household_id=household_id, recommendation_id=str(reco_id),
            status=(r or {}).get("status", ""), title=(r or {}).get("title", ""),
            category=(r or {}).get("category", ""), at=_parse_dt((r or {}).get("at", "")),
        ) for reco_id, r in actions.items()
    ])

    replace(models.RecommendationHistory, [
        models.RecommendationHistory(
            household_id=household_id, recommendation_id=r.get("id", ""),
            status=r.get("status", ""), title=r.get("title", ""), category=r.get("category", ""),
            at=_parse_dt(r.get("at", "")),
        ) for r in (payload.get("recommendationHistory", []) or [])[:50]
    ])

    # Audit log and net worth history are append-only from the frontend's point
    # of view -- it always sends its full local copy, so we only insert entries
    # the database doesn't already have (by exact timestamp/section/action, or
    # by month for net worth) rather than deleting history on every save.
    existing_audit_keys = {
        (r.ts.replace(tzinfo=None).isoformat() if r.ts else "", r.section, r.action, r.note)
        for r in db.query(models.AuditLogEntry).filter(models.AuditLogEntry.household_id == household_id)
    }
    for r in payload.get("auditLog", []) or []:
        ts_parsed = _parse_dt(r.get("ts", ""))
        key = (ts_parsed.replace(tzinfo=None).isoformat(), r.get("section", ""), r.get("action", ""), r.get("note", ""))
        if key in existing_audit_keys:
            continue
        db.add(models.AuditLogEntry(
            household_id=household_id, ts=ts_parsed, section=r.get("section", ""),
            action=r.get("action", ""), count=int(r.get("count") or 0), note=r.get("note", ""),
        ))

    existing_months = {
        r.month for r in db.query(models.NetWorthSnapshot).filter(models.NetWorthSnapshot.household_id == household_id)
    }
    for r in payload.get("netWorthHistory", []) or []:
        month = r.get("month", "")
        if not month:
            continue
        if month in existing_months:
            row = db.query(models.NetWorthSnapshot).filter(
                models.NetWorthSnapshot.household_id == household_id,
                models.NetWorthSnapshot.month == month,
            ).first()
            row.net_worth = float(r.get("netWorth") or 0)
            row.ts = _parse_dt(r.get("ts", ""))
        else:
            db.add(models.NetWorthSnapshot(
                household_id=household_id, month=month, net_worth=float(r.get("netWorth") or 0),
                ts=_parse_dt(r.get("ts", "")),
            ))

    db.commit()


def _parse_dt(value):
    if not value:
        return datetime.now(timezone.utc)
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except Exception:
        return datetime.now(timezone.utc)
