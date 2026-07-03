# Changelog

## v0.9.2-cashflow-reconciliation

### Added
- Added Aureon Reconcile: transaction-to-plan cash-flow reconciliation.
- Added reporting period selector for Command, Cash Flow, Budget, and Transaction Center.
- Added cash-flow modes: Actual + Planned Remaining, Actual Only, Planned Only, and Period Average.
- Added transaction treatment classification: income, expense, bill payment, debt payment, credit-card payment, transfer, goal contribution, and exclude.
- Added reconciliation summary panel showing matched bills, matched debt payments, matched income streams, selected period, and transactions used.
- Added treatment visibility in the Transaction Ledger and CSV import preview.

### Fixed
- Fixed double counting where imported transactions were added on top of planned income, bills, debts, and budget records.
- Fixed distorted cash flow when importing multiple months of transactions by defaulting actuals to the selected period and monthlyizing multi-month views.
- Fixed credit-card payment and internal transfer handling so they do not inflate spending when underlying purchases are already imported.


## v0.9.1-transaction-center

Codename: **Aureon Ledger**.

### Added

- Transaction Center workspace under Plan/Data navigation.
- Transaction ledger source records persisted in SQLite and JSON backup.
- CSV transaction import with preview, merchant normalization, category inference, duplicate detection, and apply flow.
- Transaction Data Workspace section for add/edit/delete of transaction records.
- Spending-by-category and top-merchant analytics.
- Built-in merchant/category rules for common household spending patterns.
- Budget actuals can now be transaction-backed when ledger records are available.
- Source traceability can now include transactions in calculation drawers and recommendations.
- Demo seed transactions and transaction rules.
- Frontend smoke coverage for Transaction Center and import preview.

### Kept

- v0.9.0 Forecast Lab / Aureon Horizon.
- v0.8.5 classic fixed Command page layout.
- RBAC multi-user login.
- Admin, Power User, Basic User, and View-Only roles.
- Premium theme spectrum.
- Money Map under Data.
- Sentinel recommendations.

### Checks

- `python -m py_compile backend/app/*.py` passed.
- `node --check assets/app.js` passed.
- `cd backend && python -m pytest tests -q` passed: 16 tests.
- `node tests/frontend-smoke.mjs` passed.


## v0.9.0-forecast-lab

### Added
- Added Forecast Lab / Aureon Horizon workspace.
- Added 30-day, 90-day, and 12-month forecast horizon controls.
- Added projected cash-balance chart with zero-line risk visibility.
- Added forecast KPI cards for Ending Cash, Lowest Month, Cash Runway, and Goal Gap.
- Added source-linked Upcoming Money Calendar.
- Added Monthly Forecast Table with income, outflow, net, goal pressure, and projected cash.
- Added Forecast Risk panel for shortfalls, low cash cushion, negative monthly plan, and goal funding gaps.
- Added Forecast Assumptions panel with source values used by the forecast.
- Added universal drilldown support for the Forecast node.

### Kept
- Kept v0.8.5 classic fixed Command page panels.
- Kept premium theme pack.
- Kept multi-user login and RBAC.
- Kept Money Map under Data and consolidated top navigation.

### Tested
- Python compile check.
- JavaScript syntax check.
- Backend API tests.
- Frontend smoke test.

## v0.8.5-command-classic-rbac

### Changed
- Reverted the Command page to the simpler v0.8.2 fixed panel layout.
- Removed Command dashboard drag handles, resize controls, Save layout, and Reset layout controls from the user interface.
- Restored the classic KPI strip, main analytics column, and right-side Sentinel/recommendation column.
- Kept RBAC, multi-user login, and Settings → Users and roles from v0.8.3/v0.8.4.
- Kept all premium themes: Cosmic Artistry, Deep Vintage Mood, Metallic Chic, Light, Dark, Aurora, Nebula, Solar, and Graphite.
- Updated app version to `0.8.5-command-classic-rbac`.

### Tested
- Python compile check.
- JavaScript syntax check.
- Backend API tests.
- Frontend smoke test.


## v0.8.4-command-layout-simplified

### Added

- Added three premium theme modes inspired by the provided palettes:
  - **Cosmic Artistry**: #212A31, #2E3944, #124E66, #748D92, #D3D9D4.
  - **Deep Vintage Mood**: #244855, #E64833, #874F41, #90AEAD, #FBE9D0.
  - **Metallic Chic**: #3D52A0, #7091E6, #8697C4, #ADBBDA, #EDE8F5.
- Added a customizable Command dashboard layout.
- Added draggable Command panels with move up/down controls.
- Added panel sizing controls: 1×, 2×, 3×, and Full width.
- Added Save layout and Reset layout controls.
- Added layout persistence under `state.ui.commandLayout`.
- Added multi-user login with username + passphrase.
- Added RBAC roles: Admin, Power User, Basic User, and View-Only.
- Added Settings → Users and roles admin panel.
- Added API endpoints for listing, creating, updating, deleting, deactivating, and resetting users.
- Added SQLite additive migration so existing installs gain `username`, `role`, `is_active`, `updated_at`, and `last_login_at` columns.
- Added backend tests for Admin user creation, duplicate usernames, and View-Only write blocking.
- Added frontend smoke checks for premium themes, Command layout controls, and Users/Roles UI.

### Changed

- App version updated to `0.8.4-command-layout-simplified`.
- Login screen now asks for username and passphrase. The first/default user is `owner`.
- Command page now uses a uniform 12-column panel grid rather than fixed KPI/main/aside layout.
- Kept the existing `aureon-finance-os-v0.8.0` localStorage key to avoid unnecessary client-side data migration.

### Security / Access Control

- Admin is required for user management.
- View-Only can inspect dashboards, drilldowns, reports, and source records but cannot persist changes through the API.
- Existing single-user deployments upgrade in place to an `owner` Admin account using the existing passphrase.

### Verified

- `python -m py_compile backend/app/*.py`
- `node --check assets/app.js`
- `cd backend && python -m pytest tests -q` → 16 passed
- `node tests/frontend-smoke.mjs` → all checks passed after `npm install`

### Not verified in this sandbox

- `docker compose config`
- `docker compose up --build`

Docker is not installed in this execution environment.

## v0.8.1-navigation-polish

### Added

- Added grouped top navigation to prevent horizontal menu scrolling.
- Added Plan submenu: Cash Flow, Budget, Debt Center, Goals, Retirement, Forecast, and Scenarios.
- Added Intelligence submenu: AI Coach / Sentinel and Reports.
- Added Data submenu with Data Workspace and Money Map.
- Added a direct View Money Map button inside the Data Workspace.
- Added frontend smoke checks confirming Money Map is nested under Data and the top-level menu is consolidated.

### Changed

- Moved Money Map out of the primary top-level menu and under Data.
- App version updated to `0.8.1-navigation-polish`.
- Kept the existing `aureon-finance-os-v0.8.0` localStorage key to avoid unnecessary client-side data migration for this minor navigation release.

## v0.8.0-intelligence-engine

### Added

- Added **Aureon Sentinel**, the local recommendation intelligence engine.
- Added prioritized recommendation objects with severity, category, priority score, confidence, effort, timeframe, logic, source records, and next action.
- Added **Next Best Dollar** routing plan to the Command dashboard and AI Coach recommendation center.
- Added recommendation detail drawer showing why the recommendation was generated, deterministic decision logic, linked calculation, source records, and related workspace navigation.
- Added accept, snooze, and dismiss controls for recommendations.
- Added persisted recommendation actions and recommendation history in SQLite.
- Added recommendation history panel in AI Coach.
- Added frontend smoke checks for Sentinel recommendation center and recommendation drawer.
- Added backend API test for recommendation action/history persistence.

### Changed

- App version updated to `0.8.0-intelligence-engine`.
- Frontend storage key changed to `aureon-finance-os-v0.8.0` with migration from `aureon-finance-os-v0.7.0` and the old WealthPath localStorage key.
- Dashboard recommendation card now uses priority-sorted source-linked Sentinel recommendations.
- AI Coach now acts as both an optional AI prompt area and a deterministic recommendation center.
- Reports continue to use the current rules stack but now receive richer recommendation metadata.

### Verified

- `python -m py_compile backend/app/*.py`
- `node --check assets/app.js`
- `cd backend && python -m pytest tests -q` → 14 passed
- `node tests/frontend-smoke.mjs` → all checks passed after `npm install`

### Not verified in this sandbox

- `docker compose config`
- `docker compose up --build`

Docker is not installed in this execution environment.

## v0.7.0-nextgen-command-center

### Added

- Rebranded from WealthPath Command Center to Aureon Finance OS.
- Expanded primary navigation into a finance OS workspace structure.
- Universal drilldown drawer for KPIs, Money Map nodes, chart flows, recommendations, and table rows.
- Explain Calculation component showing formula, inputs, source records, assumptions, warnings, and confidence notes.
- Source-record link model that routes users back to the Data Workspace section behind each value.
- Data Health system for missing income, missing assets, stale bills, unlinked secured debt, invalid values, allocation totals, and calculation errors.
- New Cash Flow workspace with Sankey-style money map.
- New Budget workspace with planned vs actual categories and watchlists.
- New Debt Center with payoff estimates, DTI, credit utilization, avalanche, and snowball priority views.
- New Goals workspace with large purchase progress and required monthly savings.
- New Retirement/TSP workspace with projection chart, contribution pacing, and allocation drift.
- New Forecast workspace with 12-month projected cash balance.
- New Settings/Admin workspace with onboarding focus, backup/restore, security, and data health.
- AUREON environment-variable namespace with WEALTHPATH fallback compatibility.
