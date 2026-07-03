"""WealthPath backend API tests.

Run from the backend/ directory:

    pip install -r requirements.txt pytest httpx
    python -m pytest tests/ -v

Uses a throwaway SQLite file per test session (AUREON_DB_PATH is set
before the app modules import), so it never touches a real /data volume.
"""
import os
import sys
import tempfile

# Configure environment BEFORE importing the app (module-level env reads).
_tmpdir = tempfile.mkdtemp(prefix="aureon-test-")
os.environ["AUREON_DB_PATH"] = os.path.join(_tmpdir, "test.db")
os.environ["AUREON_SECRET_KEY"] = "unit-test-secret-key-not-a-placeholder"
os.environ["AUREON_DEFAULT_PASSPHRASE"] = "test-passphrase"

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import pytest
from fastapi.testclient import TestClient

from app.main import app, using_default_secrets
from app import crypto

client = TestClient(app)


@pytest.fixture(scope="session", autouse=True)
def _run_app_lifespan():
    # Entering the client context runs the FastAPI startup event, which creates
    # the tables and bootstraps the household from AUREON_DEFAULT_PASSPHRASE.
    with client:
        yield


def login(passphrase="test-passphrase"):
    return client.post("/api/login", json={"passphrase": passphrase})


# ---------------------------------------------------------------------------
# Health + secrets posture
# ---------------------------------------------------------------------------
def test_health():
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["version"] == "0.9.2-cashflow-reconciliation"
    assert body["defaultSecrets"] is False  # real values set above


def test_default_secret_detection_logic():
    assert using_default_secrets() is False
    old = os.environ["AUREON_SECRET_KEY"]
    os.environ["AUREON_SECRET_KEY"] = "change-this-to-a-long-random-string"
    assert using_default_secrets() is True
    os.environ["AUREON_SECRET_KEY"] = old


# ---------------------------------------------------------------------------
# Auth
# ---------------------------------------------------------------------------
def test_login_failure():
    res = login("wrong-passphrase")
    assert res.status_code == 401


def test_login_success_and_session():
    res = login()
    assert res.status_code == 200
    assert res.json()["ok"] is True
    ses = client.get("/api/session")
    assert ses.status_code == 200


def test_session_requires_cookie():
    bare = TestClient(app)
    assert bare.get("/api/session").status_code == 401
    assert bare.get("/api/state").status_code == 401


def test_change_passphrase_roundtrip():
    login()
    bad = client.post("/api/change-passphrase",
                      json={"current_passphrase": "nope", "new_passphrase": "next-passphrase"})
    assert bad.status_code == 401
    short = client.post("/api/change-passphrase",
                        json={"current_passphrase": "test-passphrase", "new_passphrase": "abc"})
    assert short.status_code == 400
    ok = client.post("/api/change-passphrase",
                     json={"current_passphrase": "test-passphrase", "new_passphrase": "next-passphrase"})
    assert ok.status_code == 200
    assert login("test-passphrase").status_code == 401
    assert login("next-passphrase").status_code == 200
    # restore for later tests
    client.post("/api/change-passphrase",
                json={"current_passphrase": "next-passphrase", "new_passphrase": "test-passphrase"})


# ---------------------------------------------------------------------------
# State round-trip + relational integrity
# ---------------------------------------------------------------------------
def _base_state(**over):
    state = {
        "profile": {"userName": "Test", "currentAge": 47, "plannedRetirementAge": 67},
        "tsp": {"currentBalance": 100000, "targetGoal": 1000000, "salary": 150000,
                "employeeContributionAnnual": 24500, "returns": {"moderate": 0.08}},
        "assets": [{"id": "asset-home", "name": "Home", "category": "Real Estate", "value": 450000}],
        "debts": [{"id": "debt-m1", "name": "First Mortgage", "type": "Mortgage",
                   "balance": 280000, "apr": 5.5, "minimumPayment": 2100,
                   "securedByAssetId": "asset-home"}],
        "incomeStreams": [], "bills": [], "budgetCategories": [], "discretionaryFunds": [],
        "largePurchases": [], "allocation": [], "creditAccounts": [],
        "creditReport": {}, "aiSettings": {"provider": "local"}, "auditLog": [],
        "netWorthHistory": [], "scenarioBoard": [], "savedScenarios": [],
        "recommendationActions": {}, "recommendationHistory": [],
    }
    state.update(over)
    return state


def test_put_and_get_state_roundtrip():
    login()
    res = client.put("/api/state", json=_base_state())
    assert res.status_code == 200, res.text
    got = client.get("/api/state").json()
    assert got["tsp"]["currentBalance"] == 100000
    assert got["assets"][0]["id"] == "asset-home"
    assert got["debts"][0]["securedByAssetId"] == "asset-home"


def test_multiple_debts_secured_by_one_asset():
    """The v0.3.6 'first + second mortgage' scenario, end-to-end through the DB."""
    login()
    state = _base_state()
    state["debts"].append({"id": "debt-m2", "name": "Second Mortgage / HELOC", "type": "HELOC",
                           "balance": 40000, "apr": 8.0, "minimumPayment": 400,
                           "securedByAssetId": "asset-home"})
    assert client.put("/api/state", json=state).status_code == 200
    got = client.get("/api/state").json()
    secured = [d for d in got["debts"] if d["securedByAssetId"] == "asset-home"]
    assert len(secured) == 2


def test_invalid_secured_by_asset_rejected():
    login()
    state = _base_state()
    state["debts"][0]["securedByAssetId"] = "asset-does-not-exist"
    res = client.put("/api/state", json=state)
    assert res.status_code == 400
    assert "missing asset" in res.json()["detail"]
    # And the previous valid state is untouched
    got = client.get("/api/state").json()
    assert got["debts"] and got["debts"][0]["securedByAssetId"] == "asset-home"


def test_non_object_payload_rejected():
    login()
    assert client.put("/api/state", json=[1, 2, 3]).status_code == 400


def test_recommendation_actions_roundtrip():
    login()
    state = _base_state()
    state["recommendationActions"] = {
        "reco-route-surplus": {
            "status": "accepted", "at": "2026-07-03T10:00:00+00:00",
            "title": "Assign the monthly surplus", "category": "Next Best Dollar",
        }
    }
    state["recommendationHistory"] = [{
        "id": "reco-route-surplus", "status": "accepted",
        "at": "2026-07-03T10:00:00+00:00",
        "title": "Assign the monthly surplus", "category": "Next Best Dollar",
    }]
    assert client.put("/api/state", json=state).status_code == 200
    got = client.get("/api/state").json()
    assert got["recommendationActions"]["reco-route-surplus"]["status"] == "accepted"
    assert got["recommendationHistory"][0]["id"] == "reco-route-surplus"


# ---------------------------------------------------------------------------
# AI settings encryption at rest
# ---------------------------------------------------------------------------
def test_ai_key_encrypted_at_rest_and_decrypts():
    login()
    state = _base_state(aiSettings={"provider": "openai", "baseUrl": "https://api.example.com/v1",
                                    "model": "test-model", "apiKey": "sk-secret-123", "temperature": 0.3})
    assert client.put("/api/state", json=state).status_code == 200
    got = client.get("/api/state").json()
    assert got["aiSettings"]["apiKey"] == "sk-secret-123"
    # Raw DB row must not contain the plaintext key
    import sqlite3
    con = sqlite3.connect(os.environ["AUREON_DB_PATH"])
    row = con.execute("SELECT api_key_encrypted FROM ai_settings").fetchone()
    con.close()
    assert row and row[0] and "sk-secret-123" not in row[0]
    assert crypto.decrypt_value(row[0]) == "sk-secret-123"


# ---------------------------------------------------------------------------
# TSP market CSV import
# ---------------------------------------------------------------------------
TSP_CSV = """Date,C Fund,G Fund
2026-06-01,95.12,18.90
2026-06-02,95.87,18.91
2026-06-03,94.55,18.92
"""


def test_tsp_csv_import_and_fetch():
    login()
    res = client.post("/api/tsp-market/import", json={"csv": TSP_CSV})
    assert res.status_code == 200
    assert res.json()["imported"] == 6  # 3 dates x 2 funds
    # Re-import is idempotent (updates, not duplicates)
    res2 = client.post("/api/tsp-market/import", json={"csv": TSP_CSV})
    assert res2.json()["imported"] == 0
    market = client.get("/api/tsp-market").json()
    assert len(market["funds"]["C Fund"]) == 3
    assert any(e["label"] == "Black Monday" for e in market["events"])


def test_tsp_csv_import_garbage_rejected_cleanly():
    login()
    res = client.post("/api/tsp-market/import", json={"csv": ""})
    # Empty CSV parses to zero rows -- not an error, but must not crash
    assert res.status_code == 200
    assert res.json()["imported"] == 0



def test_user_management_admin_can_create_view_only_and_view_only_cannot_save():
    login()
    created = client.post('/api/users', json={
        'name': 'Viewer', 'username': 'viewer', 'role': 'view_only', 'passphrase': 'viewer-passphrase'
    })
    assert created.status_code == 200, created.text
    users = client.get('/api/users')
    assert users.status_code == 200
    assert any(u['username'] == 'viewer' and u['role'] == 'view_only' for u in users.json()['users'])

    viewer_client = TestClient(app)
    with viewer_client:
        auth = viewer_client.post('/api/login', json={'username': 'viewer', 'passphrase': 'viewer-passphrase'})
        assert auth.status_code == 200, auth.text
        assert auth.json()['user']['role'] == 'view_only'
        assert viewer_client.get('/api/state').status_code == 200
        blocked = viewer_client.put('/api/state', json=_base_state())
        assert blocked.status_code == 403
        assert viewer_client.get('/api/users').status_code == 403


def test_user_management_rejects_duplicate_username():
    login()
    first = client.post('/api/users', json={'name': 'Power', 'username': 'power', 'role': 'power_user', 'passphrase': 'power-passphrase'})
    assert first.status_code in (200, 400)
    duplicate = client.post('/api/users', json={'name': 'Power 2', 'username': 'power', 'role': 'basic_user', 'passphrase': 'another-passphrase'})
    assert duplicate.status_code == 400
    assert 'Username already exists' in duplicate.json()['detail']


def test_transactions_roundtrip_and_persist():
    login()
    state = _base_state()
    state["transactions"] = [{
        "id": "txn-test-1", "date": "2026-07-21", "merchant": "WALMART SUPERCENTER",
        "normalizedMerchant": "Walmart", "account": "Checking", "category": "Groceries",
        "type": "Expense", "amount": -86.42, "status": "Posted", "notes": "test import",
        "source": "Unit Test",
    }]
    res = client.put("/api/state", json=state)
    assert res.status_code == 200, res.text
    got = client.get("/api/state").json()
    assert got["transactions"][0]["id"] == "txn-test-1"
    assert got["transactions"][0]["normalizedMerchant"] == "Walmart"
    assert got["transactions"][0]["amount"] == -86.42
