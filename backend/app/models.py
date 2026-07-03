import uuid
from datetime import datetime, timezone

from sqlalchemy import (
    Column, String, Float, Integer, Boolean, DateTime, ForeignKey, Text, UniqueConstraint
)
from sqlalchemy.orm import relationship

from .database import Base


def new_id(prefix):
    return f"{prefix}-{uuid.uuid4().hex[:10]}"


def now_utc():
    return datetime.now(timezone.utc)


class Household(Base):
    __tablename__ = "households"
    id = Column(String, primary_key=True, default=lambda: new_id("hh"))
    name = Column(String, nullable=False, default="My Household")
    created_at = Column(DateTime, default=now_utc)

    users = relationship("User", back_populates="household", cascade="all, delete-orphan")


class User(Base):
    __tablename__ = "users"
    id = Column(String, primary_key=True, default=lambda: new_id("usr"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False)
    name = Column(String, nullable=False)
    username = Column(String, nullable=False, default="owner")
    role = Column(String, nullable=False, default="admin")
    is_active = Column(Boolean, default=True)
    passphrase_hash = Column(String, nullable=False)
    created_at = Column(DateTime, default=now_utc)
    updated_at = Column(DateTime, default=now_utc, onupdate=now_utc)
    last_login_at = Column(DateTime, nullable=True)

    household = relationship("Household", back_populates="users")


class Profile(Base):
    __tablename__ = "profile"
    household_id = Column(String, ForeignKey("households.id"), primary_key=True)
    user_name = Column(String, default="")
    household_name = Column(String, default="")
    as_of_date = Column(String, default="")
    date_of_birth = Column(String, default="")
    planned_retirement_age = Column(Integer, default=67)
    current_age = Column(Integer, default=47)
    notes = Column(Text, default="")


class TspSettings(Base):
    __tablename__ = "tsp_settings"
    household_id = Column(String, ForeignKey("households.id"), primary_key=True)
    plan_name = Column(String, default="TSP $1M Financial Outlook")
    current_balance = Column(Float, default=0)
    target_goal = Column(Float, default=1_000_000)
    salary = Column(Float, default=0)
    employee_contribution_annual = Column(Float, default=0)
    catch_up_annual = Column(Float, default=0)
    agency_match_percent = Column(Float, default=0.05)
    projection_end_age = Column(Integer, default=67)
    inflation_rate = Column(Float, default=0.025)
    salary_growth_rate = Column(Float, default=0.02)
    pay_periods = Column(Integer, default=26)
    return_conservative = Column(Float, default=0.06)
    return_moderate = Column(Float, default=0.08)
    return_aggressive = Column(Float, default=0.10)


class CreditReportInfo(Base):
    __tablename__ = "credit_report"
    household_id = Column(String, ForeignKey("households.id"), primary_key=True)
    bureau = Column(String, default="")
    score = Column(Integer, default=0)
    report_date = Column(String, default="")


class AiSettingsRow(Base):
    __tablename__ = "ai_settings"
    household_id = Column(String, ForeignKey("households.id"), primary_key=True)
    provider = Column(String, default="local")
    base_url = Column(String, default="")
    model = Column(String, default="")
    api_key_encrypted = Column(Text, default="")
    temperature = Column(Float, default=0.3)


class TimestampMixin:
    created_at = Column(DateTime, default=now_utc)
    updated_at = Column(DateTime, default=now_utc, onupdate=now_utc)


class IncomeStream(Base, TimestampMixin):
    __tablename__ = "income_streams"
    id = Column(String, primary_key=True, default=lambda: new_id("inc"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    name = Column(String, default="")
    type = Column(String, default="")
    net_monthly = Column(Float, default=0)
    gross_monthly = Column(Float, default=0)
    reliability = Column(Float, default=100)


class Bill(Base, TimestampMixin):
    __tablename__ = "bills"
    id = Column(String, primary_key=True, default=lambda: new_id("bill"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    name = Column(String, default="")
    category = Column(String, default="")
    amount = Column(Float, default=0)
    due_day = Column(Integer, default=1)
    frequency = Column(String, default="Monthly")
    essential = Column(Boolean, default=True)
    autopay = Column(Boolean, default=False)
    last_reviewed = Column(String, default="")


class BudgetCategory(Base, TimestampMixin):
    __tablename__ = "budget_categories"
    id = Column(String, primary_key=True, default=lambda: new_id("bud"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    name = Column(String, default="")
    type = Column(String, default="")
    spend_limit = Column(Float, default=0)
    spent = Column(Float, default=0)


class Transaction(Base, TimestampMixin):
    __tablename__ = "transactions"
    id = Column(String, primary_key=True, default=lambda: new_id("txn"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    date = Column(String, default="")
    merchant = Column(String, default="")
    normalized_merchant = Column(String, default="")
    account = Column(String, default="")
    category = Column(String, default="")
    type = Column(String, default="Expense")
    amount = Column(Float, default=0)
    status = Column(String, default="Posted")
    notes = Column(Text, default="")
    source = Column(String, default="Manual")


class DiscretionaryFund(Base, TimestampMixin):
    __tablename__ = "discretionary_funds"
    id = Column(String, primary_key=True, default=lambda: new_id("fund"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    name = Column(String, default="")
    allocation = Column(Float, default=0)
    used = Column(Float, default=0)
    purpose = Column(String, default="")


class Asset(Base, TimestampMixin):
    __tablename__ = "assets"
    id = Column(String, primary_key=True, default=lambda: new_id("asset"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    name = Column(String, default="")
    category = Column(String, default="")
    value = Column(Float, default=0)
    growth_rate = Column(Float, default=0)
    liquid = Column(Boolean, default=False)
    locked = Column(Boolean, default=False)
    sync_source = Column(String, default="")

    debts = relationship("Debt", back_populates="secured_by_asset")


class Debt(Base, TimestampMixin):
    __tablename__ = "debts"
    id = Column(String, primary_key=True, default=lambda: new_id("debt"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    name = Column(String, default="")
    type = Column(String, default="")
    balance = Column(Float, default=0)
    apr = Column(Float, default=0)
    minimum_payment = Column(Float, default=0)
    secured_by_asset_id = Column(String, ForeignKey("assets.id"), nullable=True)

    secured_by_asset = relationship("Asset", back_populates="debts")


class LargePurchase(Base, TimestampMixin):
    __tablename__ = "large_purchases"
    id = Column(String, primary_key=True, default=lambda: new_id("purch"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    name = Column(String, default="")
    cost = Column(Float, default=0)
    saved = Column(Float, default=0)
    target_date = Column(String, default="")
    priority = Column(String, default="Medium")


class AllocationRow(Base, TimestampMixin):
    __tablename__ = "allocation"
    id = Column(String, primary_key=True, default=lambda: new_id("alloc"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    fund = Column(String, default="")
    current_pct = Column(Float, default=0)
    target_pct = Column(Float, default=0)


class CreditAccount(Base, TimestampMixin):
    __tablename__ = "credit_accounts"
    id = Column(String, primary_key=True, default=lambda: new_id("cred"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    creditor = Column(String, default="")
    account_type = Column(String, default="")
    balance = Column(Float, default=0)
    credit_limit = Column(Float, default=0)
    apr = Column(Float, default=0)
    minimum_payment = Column(Float, default=0)
    status = Column(String, default="Open")
    opened_date = Column(String, default="")


class AuditLogEntry(Base):
    __tablename__ = "audit_log"
    id = Column(Integer, primary_key=True, autoincrement=True)
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    ts = Column(DateTime, default=now_utc)
    section = Column(String, default="")
    action = Column(String, default="")
    count = Column(Integer, default=0)
    note = Column(String, default="")


class NetWorthSnapshot(Base):
    __tablename__ = "net_worth_history"
    id = Column(Integer, primary_key=True, autoincrement=True)
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    month = Column(String, nullable=False)
    net_worth = Column(Float, default=0)
    ts = Column(DateTime, default=now_utc)
    __table_args__ = (UniqueConstraint("household_id", "month", name="uq_networth_household_month"),)


class ScenarioBoardItem(Base):
    __tablename__ = "scenario_board"
    id = Column(Integer, primary_key=True, autoincrement=True)
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    instance_id = Column(String, default=lambda: new_id("lv"))
    lever_id = Column(String, default="")
    label = Column(String, default="")
    monthly_delta = Column(Float, default=0)
    category = Column(String, default="")
    detail = Column(String, default="")
    tsp_delta = Column(Float, default=0)
    target_debt_id = Column(String, default="")
    target_purchase_id = Column(String, default="")
    delay_months = Column(Integer, default=0)


class SavedScenario(Base):
    __tablename__ = "saved_scenarios"
    id = Column(String, primary_key=True, default=lambda: new_id("scn"))
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    name = Column(String, default="")
    saved_at = Column(DateTime, default=now_utc)
    levers_json = Column(Text, default="[]")
    total_delta = Column(Float, default=0)
    scenario_surplus = Column(Float, default=0)
    tsp_goal_year = Column(Integer, nullable=True)


class RecommendationAction(Base):
    __tablename__ = "recommendation_actions"
    household_id = Column(String, ForeignKey("households.id"), primary_key=True)
    recommendation_id = Column(String, primary_key=True)
    status = Column(String, default="")
    title = Column(String, default="")
    category = Column(String, default="")
    at = Column(DateTime, default=now_utc)


class RecommendationHistory(Base):
    __tablename__ = "recommendation_history"
    id = Column(Integer, primary_key=True, autoincrement=True)
    household_id = Column(String, ForeignKey("households.id"), nullable=False, index=True)
    recommendation_id = Column(String, default="")
    status = Column(String, default="")
    title = Column(String, default="")
    category = Column(String, default="")
    at = Column(DateTime, default=now_utc)


class MarketDataPoint(Base):
    __tablename__ = "market_data_cache"
    id = Column(Integer, primary_key=True, autoincrement=True)
    symbol = Column(String, nullable=False, index=True)
    date = Column(String, nullable=False)
    close = Column(Float, nullable=False)
    fetched_at = Column(DateTime, default=now_utc)
    __table_args__ = (UniqueConstraint("symbol", "date", name="uq_market_symbol_date"),)


class MarketEvent(Base):
    __tablename__ = "market_events"
    id = Column(Integer, primary_key=True, autoincrement=True)
    date = Column(String, nullable=False)
    label = Column(String, nullable=False)
    category = Column(String, default="")
    description = Column(String, default="")
