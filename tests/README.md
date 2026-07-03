# Aureon tests

## Backend API tests — `backend/tests/test_api.py`

14 pytest cases against a throwaway SQLite database (never touches a real `/data` volume):
health + default-secret detection, login success/failure, session gating,
change-passphrase round-trip, full-state PUT/GET round-trip, the
first+second-mortgage-on-one-asset scenario, invalid `securedByAssetId`
rejection (with the prior state verified intact), non-object payload rejection,
AI-key encryption at rest (checked against the raw SQLite file), and TSP CSV
import (including idempotent re-import and empty input).

```bash
cd backend
pip install -r requirements.txt pytest httpx
python -m pytest tests/ -v
```

## Frontend smoke test — `tests/frontend-smoke.mjs`

A 34+ check jsdom walkthrough that loads the real `index.html` + `seed.js` +
`app.js` with the API simulated offline: offline login path, dashboard render,
chart order (Net Worth first), the TSP estimated-history segment, the "Now"
marker landing inside the plot, net-worth gridlines/context lines/legend,
KPI click-through popup, contribution pacing + passphrase UI, truthful offline
save status with retry, versioned export filename, every view rendering, Aureon Sentinel recommendation center, Next Best Dollar routing, recommendation drawer, and
zero console errors end to end.

```bash
npm install jsdom
node tests/frontend-smoke.mjs
```

## Static checks

```bash
node --check assets/app.js
python -m py_compile backend/app/*.py
docker compose config   # validates docker-compose.yml + .env interpolation
```

## Manual test script (5 minutes)

1. `docker compose up -d --build`, open http://localhost:8097 → log in.
2. Dashboard: all five KPIs render; Net Worth Trend is the top chart; TSP curve shows the dotted "estimated history" with the Now pill inside the plot.
3. Click the Net Worth KPI → detail popup opens; Escape closes it.
4. Data → edit a bill → Save → pill reaches "Synced · hh:mm"; reload page, edit persisted.
5. Data → Export JSON (filename contains v0.8.0-intelligence-engine) → Import the same file → no errors.
6. Data → Allocation → paste a tsp.gov share-price CSV → Import → Dashboard fund chart renders.
7. Planning: add two levers, Process recommendation, Save scenario.
8. AI Coach: inspect Aureon Sentinel, click a recommendation, accept/snooze/dismiss it, then run a local prompt and open the "What data is sent" disclosure.
9. Reports view renders; Log out returns to the gate.
