# Architecture

Aureon Finance OS keeps the lightweight local-first WealthPath foundation and adds a finance intelligence layer.

```text
Browser
  index.html
  assets/styles.css
  assets/app.js
  data/seed.js

Frontend logic
  state normalization
  calculations
  traceability
  Money Map relationships
  Data Health
  Aureon Sentinel recommendations
  scenario engine
  reports

Backend
  FastAPI
  SQLite
  SQLAlchemy models
  session-cookie auth
  encrypted AI settings
  recommendation action/history persistence
  TSP market cache/import
```

## v0.8 intelligence engine

Aureon Sentinel runs deterministic local rules against the same data used by the dashboard. Each recommendation includes:

- stable id
- severity
- category
- priority score
- confidence
- effort
- timeframe
- body
- why it was generated
- decision logic/formula
- linked source records
- recommended next action

The user can accept, snooze, or dismiss a recommendation. These actions are persisted in SQLite and retained in recommendation history.

## Storage

- SQLite is the source of truth when the backend is reachable.
- localStorage acts as an offline cache.
- JSON export/restore preserves user-owned data.
- AI provider API keys are encrypted at rest.
