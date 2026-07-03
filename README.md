# Aureon Finance OS

**Aureon Finance OS** is a local-first, private household finance command center branched from WealthPath. It combines executive dashboards, transaction-aware cash-flow reconciliation, forecasting, budgeting, debt analysis, retirement/TSP planning, role-based access control, premium themes, source traceability, and deterministic local recommendations.

Current release:

```text
v0.9.2-cashflow-reconciliation
Codename: Aureon Reconcile
```

Aureon is designed around one core idea:

```text
Transactions are truth for the past.
Recurring records are the model for the future.
Reconciliation connects them so nothing is counted twice.
```

> **Privacy model:** Aureon is local-first by default. Your financial data is stored in your local Docker/SQLite environment unless you intentionally export it, back it up elsewhere, or configure an optional external AI provider.
>
> **Disclaimer:** Aureon is a personal financial planning and decision-support application. It is not financial, tax, legal, or investment advice.

---

## Table of contents

- [Features](#features)
- [Screenshots](#screenshots)
- [User guide](#user-guide)
- [Installation](#installation)
- [Default login and roles](#default-login-and-roles)
- [Configuration](#configuration)
- [Upgrade path](#upgrade-path)
- [Importing transactions](#importing-transactions)
- [Cash-flow reconciliation model](#cash-flow-reconciliation-model)
- [Backup and restore](#backup-and-restore)
- [Architecture](#architecture)
- [Security and privacy](#security-and-privacy)
- [Testing and validation](#testing-and-validation)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Repository layout](#repository-layout)

---

## Features

### Command Center

The Command Center is the executive home screen for the household financial picture.

Highlights:

- Net Worth
- Monthly Cash Flow
- TSP Goal Progress
- Emergency Fund
- Debt-to-Income
- Next Best Dollar
- Top Recommendations
- Budget Pressure
- Net Worth Trend
- TSP Projection
- TSP Market snapshot
- Cash Flow Summary
- Purchase Goals
- Asset Allocation
- Spending Breakdown
- Equity Snapshot

Every important number is designed to be inspectable through drilldowns, calculation explanations, source records, and related actions.

### Aureon Reconcile: cash-flow reconciliation

v0.9.2 fixes the most important data-model issue: imported transactions should not be stacked on top of planned income, bills, debt payments, and budgets.

Aureon now treats:

```text
Income / Bills / Debts / Budget = planned model
Transactions = actual posted activity
```

Cash-flow modes:

- **Actual + Planned Remaining** — default mode. Uses posted transactions for what already happened and planned records for the remaining period.
- **Actual Only** — uses transactions only.
- **Planned Only** — uses the recurring plan only.
- **Period Average** — monthlyizes a multi-month period, useful for 90-day imports.

Reporting periods:

- This Month
- Last Month
- Last 30 Days
- Last 90 Days
- Year to Date
- All Transactions

### Transaction Center / Aureon Ledger

Aureon Ledger provides transaction-level financial intelligence.

Features:

- Transaction table
- CSV transaction import
- Import preview before apply
- Duplicate detection
- Merchant normalization
- Category inference
- Transaction treatment classification
- Spending by category
- Top merchants
- Transaction-backed budget actuals
- Source-linked transaction drilldowns
- JSON backup/restore support

Transaction fields include:

- Date
- Merchant
- Normalized merchant
- Account
- Category
- Type
- Amount
- Status
- Treatment
- Notes

### Forecast Lab / Aureon Horizon

Forecast Lab shows what is likely to happen next with household cash.

Features:

- 30-day forecast
- 90-day forecast
- 12-month forecast
- Projected cash balance chart
- Zero-line risk indicator
- Ending Cash KPI
- Lowest Month KPI
- Cash Runway KPI
- Goal Gap KPI
- Upcoming Money Calendar
- Monthly forecast table
- Forecast risk panel
- Forecast assumptions panel
- Source-linked forecast events

Forecast Lab models:

- Income records
- Recurring bills
- Bill due dates
- Standalone debt payments
- Budget envelopes
- Goal contributions
- Starting liquid cash
- Projected cash runway
- Low-balance warnings
- Projected shortfall month

### Aureon Sentinel recommendations

Aureon Sentinel is the local recommendation engine.

Features:

- Local deterministic recommendations without API keys
- Priority scoring
- Next Best Dollar routing
- Recommendation details
- Why the recommendation was generated
- Linked formula/calculation
- Source records
- Recommended next action
- Accept / snooze / dismiss controls
- Recommendation history persisted locally

Example recommendations:

- Emergency fund below target
- High credit utilization
- Debt payoff risk
- Spending pressure
- Upcoming cash shortfall
- Retirement/TSP pacing issue
- Allocation drift
- Stale or missing data

### Budget Planner

Budget Planner connects planned spending to actual transaction data.

Features:

- Planned vs actual budget pressure
- Transaction-backed actuals
- Category-level spending
- Watchlist-style visibility
- Overspending indicators
- Links to transaction source records

### Debt Center

Debt Center helps understand debt position and repayment priorities.

Features:

- Mortgage, auto loan, credit card, and personal debt tracking
- Debt-to-income visibility
- Credit utilization visibility
- Debt payment modeling
- Secured debt relationships
- Linked asset/equity context
- Avalanche/snowball planning foundation

### Goals and Purchases

Goals support emergency funds, large purchases, and custom savings targets.

Features:

- Emergency fund target
- Large-purchase planning
- Goal target dates
- Required monthly savings
- Forecast goal pressure
- Goal gap analysis

### Retirement / TSP planning

Retirement workspace focuses on TSP/401k-style planning.

Features:

- Current retirement balance
- Path to $1M
- Projection chart
- Contribution pacing
- Allocation target vs current
- Allocation drift
- TSP market data import support

### Data Workspace

The Data Workspace is the source-record layer for the app.

Manage:

- Accounts
- Assets
- Debts
- Income
- Bills
- Budgets
- Transactions
- Goals
- Retirement/TSP records
- Assumptions
- Sources
- Settings

Money Map is located under **Data** because it represents the relationship graph of the financial record layer.

### Money Map

Money Map visualizes relationships between:

- Income sources
- Accounts
- Assets
- Debts
- Bills
- Goals
- Transactions
- Recommendations
- Forecast events

Clicking nodes should lead back to source records and related calculations.

### Reports

Reports provide source-linked summaries for recurring review.

Current report direction:

- Monthly household finance report
- Net worth report
- Cash-flow report
- Debt report
- Budget report
- Retirement/TSP report
- Goal report
- Data health report

### Premium themes

Aureon includes nine selectable themes:

- Light
- Dark
- Aurora
- Nebula
- Solar
- Graphite
- Cosmic Artistry
- Deep Vintage Mood
- Metallic Chic

The theme selector shows the active icon, palette swatches, and label. Theme selection is persisted locally.

### Multi-user login and RBAC

Aureon supports multiple users and four roles:

| Role | Access model |
|---|---|
| Admin | Full app access, user management, settings, save/import/export |
| Power User | Planning, data updates, imports, reports |
| Basic User | Common household finance updates |
| View-Only | Dashboards, reports, drilldowns, read-only access |

Admin users can manage users from **Settings → Users and roles**.

---

## Screenshots

These repository screenshots are lightweight visual guides for the major areas of the app. Replace them with live app screenshots after your first local run if you want the GitHub README to show exact runtime data.

### Command Center

![Aureon Command Center](docs/screenshots/command-center.svg)

### Forecast Lab

![Aureon Forecast Lab](docs/screenshots/forecast-lab.svg)

### Transaction Center

![Aureon Transaction Center](docs/screenshots/transaction-center.svg)

### Themes and RBAC

![Aureon themes and RBAC](docs/screenshots/themes-rbac.svg)

Recommended real screenshots to capture later:

```text
Command Center
Cash Flow with Reconciliation Panel
Transaction Center Import Preview
Forecast Lab 12-Month View
Data Workspace
Money Map
Settings → Users and Roles
Theme Selector
```

---

## User guide

### 1. First login

Open Aureon in your browser:

```text
http://localhost:8097
```

For upgraded installs, the migrated first user is usually:

```text
Username: owner
Passphrase: your existing Aureon passphrase
```

For a brand-new install, the first passphrase comes from:

```text
AUREON_DEFAULT_PASSPHRASE
```

After first login, change the passphrase from the app.

### 2. Start with Command

Use **Command** to review the household’s top-level financial position:

1. Review KPI cards.
2. Open recommendations from Sentinel.
3. Inspect Net Worth Trend and Cash Flow Summary.
4. Use drilldowns to trace values back to records.
5. Check data health warnings before making decisions.

### 3. Use the period selector

When transactions have been imported, choose the correct reporting period:

- **This Month** for current monthly review.
- **Last 90 Days** for spending trend analysis.
- **Year to Date** for annual review.
- **All Transactions** only for full ledger inspection.

A three-month import should usually be viewed using **Last 90 Days** or **Period Average**, not as a single-month cash-flow result.

### 4. Choose the cash-flow mode

Use these modes based on the question you are asking:

| Mode | Best for |
|---|---|
| Actual + Planned Remaining | Best default for current month planning |
| Actual Only | Reviewing posted activity only |
| Planned Only | Reviewing the recurring plan without transactions |
| Period Average | Monthlyizing 60/90-day imports |

### 5. Import transactions

Go to:

```text
Data → Transactions
```

Then:

1. Paste or upload a CSV.
2. Preview rows.
3. Review merchant normalization.
4. Review inferred categories.
5. Check duplicate warnings.
6. Apply clean rows.
7. Revisit Cash Flow and Budget to review actuals.

### 6. Reconcile cash flow

Use the reconciliation panel to see how Aureon is connecting transactions to the planned model.

Look for:

- Matched bills
- Matched debt payments
- Matched income streams
- Credit-card payments classified correctly
- Transfers excluded from normal spending
- Duplicates flagged before import

### 7. Review Forecast Lab

Go to:

```text
Plan → Forecast
```

Use Forecast Lab to answer:

- What will cash look like in 30, 90, or 365 days?
- Which month has the lowest projected cash?
- Is there a shortfall risk?
- Are goal contributions creating pressure?
- Which assumptions drive the forecast?

### 8. Use Sentinel recommendations

Go to:

```text
Intelligence → AI Coach / Sentinel
```

For each recommendation:

1. Open details.
2. Read the reason and source records.
3. Review the linked calculation.
4. Accept, snooze, or dismiss.

### 9. Manage users and roles

Admin users can go to:

```text
Settings → Users and roles
```

Use this area to:

- Add users
- Assign roles
- Reset temporary passphrases
- Deactivate users
- Remove users

### 10. Change themes

Use the theme selector in the app header to switch between light, dark, alternate, and premium themes.

Recommended options:

- **Metallic Chic** for a bright premium dashboard.
- **Cosmic Artistry** for a dark command-center look.
- **Deep Vintage Mood** for a warmer retro-futurist style.

---

## Installation

### Requirements

- Docker Desktop or Docker Engine
- Docker Compose v2
- Git, if cloning from GitHub
- A modern browser

Optional for local development:

- Python 3.11+
- Node.js 20+
- npm

### Clone the repository

```bash
git clone https://github.com/echofoxx/AureonFinanceOS.git
cd AureonFinanceOS
```

### Create environment file

Mac / Linux / Synology:

```bash
cp .env.example .env
```

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Edit `.env` and set real values:

```env
AUREON_SECRET_KEY=replace-with-a-long-random-secret
AUREON_DEFAULT_PASSPHRASE=replace-with-a-first-login-passphrase
AUREON_COOKIE_SECURE=false
```

Generate a strong secret on Mac/Linux/Synology:

```bash
openssl rand -hex 32
```

### Start the app

```bash
docker compose down
docker compose up --build
```

Open:

```text
http://localhost:8097
```

### Run in detached mode

```bash
docker compose up -d --build
```

Stop:

```bash
docker compose down
```

View logs:

```bash
docker compose logs -f
```

### Windows PowerShell quick start

```powershell
git clone https://github.com/echofoxx/AureonFinanceOS.git
cd AureonFinanceOS
Copy-Item .env.example .env
notepad .env
docker compose down
docker compose up --build
```

### Synology NAS quick start

From SSH:

```bash
cd /volume1/docker
git clone https://github.com/echofoxx/AureonFinanceOS.git
cd AureonFinanceOS
cp .env.example .env
nano .env
docker compose down
docker compose up -d --build
```

Then open:

```text
http://<NAS-IP>:8097
```

---

## Default login and roles

Existing upgraded installs use:

```text
Username: owner
Passphrase: your existing Aureon passphrase
```

For a new install, the first passphrase is controlled by:

```text
AUREON_DEFAULT_PASSPHRASE
```

After first login:

1. Change the owner passphrase.
2. Create additional users if needed.
3. Assign roles.
4. Do not keep the default passphrase in production-like use.

---

## Configuration

Important environment variables:

| Variable | Purpose |
|---|---|
| `AUREON_SECRET_KEY` | Signs session cookies and derives the local encryption key for optional AI provider keys |
| `AUREON_DEFAULT_PASSPHRASE` | First-login household bootstrap passphrase |
| `AUREON_COOKIE_SECURE` | Set to `true` only when serving over HTTPS |

Notes:

- Do not commit `.env`.
- Commit `.env.example` only.
- If `AUREON_SECRET_KEY` changes, active sessions reset and optional stored AI provider keys may need to be re-entered. Financial records are not intended to be affected.

---

## Upgrade path

When moving between package folders or releases, safest path:

1. Open the current Aureon app.
2. Export a JSON backup from Settings/Data.
3. Stop the old container.
4. Start the new version.
5. Restore the JSON backup.
6. Verify Command, Cash Flow, Transactions, Forecast, and Settings.

Recommended commands:

```bash
docker compose down
cp .env.example .env
docker compose up --build
```

If using the same Git repository and Docker volume, review release notes before deleting volumes.

---

## Importing transactions

Supported CSV headers include:

```text
Date,Description,Amount,Account,Category,Type,Notes
```

Common aliases also work:

```text
transaction date, posting date, merchant, payee, memo, debit, credit, value, account name
```

Example:

```csv
Date,Description,Amount,Account,Category
2026-07-21,WALMART SUPERCENTER,-86.42,Checking,Groceries
2026-07-22,DFAS PAYROLL DIRECT DEP,8350.00,Checking,Income
2026-07-23,SHELL OIL,-54.12,Checking,Fuel
```

Transaction treatments:

| Treatment | Cash-flow behavior |
|---|---|
| income | Counts as actual income |
| expense | Counts as actual spending |
| bill payment | Counts as actual bill outflow and can match planned bills |
| debt payment | Counts once as cash outflow and can match planned debt payments |
| credit card payment | Treated as payment/transfer, not duplicate spending when purchases are imported |
| transfer | Excluded from normal income/spending |
| goal contribution | Treated as savings/goal movement depending on view |
| exclude | Ignored in cash-flow calculations |

---

## Cash-flow reconciliation model

The reconciliation model prevents double counting.

### Before v0.9.2 problem

```text
Planned mortgage payment: -$2,300
Imported mortgage transaction: -$2,300
Incorrect cash-flow impact: -$4,600
```

### v0.9.2 behavior

```text
Planned mortgage payment: -$2,300
Imported mortgage transaction: -$2,300
Matched actual cash-flow impact: -$2,300
```

### Credit-card payment example

If both credit-card purchases and checking-account payments are imported:

```text
Credit-card groceries: -$120
Credit-card fuel: -$60
Checking payment to credit card: -$180
```

Correct spending:

```text
-$180 from purchases, not -$360
```

The payment is treated as a credit-card payment/transfer rather than a second expense.

---

## Backup and restore

Aureon supports local data ownership through JSON backup and restore.

Recommended backup habits:

- Export before each upgrade.
- Export before large CSV imports.
- Keep backups outside the app folder.
- Do not commit real backups to GitHub.

Do not commit:

```text
.env
*.db
*.sqlite
*.sqlite3
private financial exports
real bank statements
real transaction CSVs
```

---

## Architecture

High-level architecture:

```text
Browser UI
  ├─ Command Center
  ├─ Plan Workspaces
  ├─ Intelligence Workspaces
  ├─ Data Workspace
  └─ Settings/Admin

Frontend
  ├─ index.html
  ├─ assets/styles.css
  └─ assets/app.js

Backend
  ├─ FastAPI
  ├─ SQLite
  ├─ Session auth
  ├─ RBAC enforcement
  ├─ State persistence
  ├─ Backup/restore
  ├─ Recommendation history
  └─ Transaction persistence

Runtime
  ├─ Docker Compose
  ├─ Nginx frontend
  └─ API container
```

Core design patterns:

- Local-first state
- Source-record traceability
- Explainable calculations
- Actual-vs-planned reconciliation
- Role-based access control
- Deterministic local recommendations
- Optional provider integration only when configured

See also:

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md)
- [`docs/TRACEABILITY_MODEL.md`](docs/TRACEABILITY_MODEL.md)
- [`docs/SECURITY.md`](docs/SECURITY.md)

---

## Security and privacy

Aureon is designed for local-first use.

Security features:

- Passphrase login
- Signed session cookie
- RBAC roles
- Admin-only user management
- View-Only API write blocking
- Local SQLite persistence
- Optional AI provider transparency
- `.env.example` for safe configuration
- `.env` excluded from Git

Deployment notes:

- Use `AUREON_COOKIE_SECURE=true` only behind HTTPS.
- Do not expose the app directly to the public internet without proper reverse proxy, TLS, access controls, and network protections.
- Do not commit private financial data.
- Review logs before sharing support bundles.

---

## Testing and validation

Run syntax and test checks:

```bash
python -m py_compile backend/app/*.py
cd backend && python -m pytest tests -q
cd ..
node --check assets/app.js
npm install
node tests/frontend-smoke.mjs
```

Docker checks:

```bash
docker compose config
docker compose up --build
```

Manual smoke test:

1. Login as owner.
2. Open Command.
3. Change reporting period.
4. Change cash-flow mode.
5. Open Cash Flow reconciliation panel.
6. Open Transaction Center.
7. Import a small CSV sample.
8. Verify duplicate detection.
9. Verify Budget actuals.
10. Open Forecast Lab.
11. Switch themes.
12. Create a View-Only user.
13. Confirm View-Only cannot save changes.
14. Export a JSON backup.
15. Restore backup in a clean environment.

---

## Troubleshooting

### `cp .env.example .env` did nothing

That is normal on Mac/Linux. It usually prints nothing when successful. Check:

```bash
ls -la
```

Windows PowerShell:

```powershell
dir -Force
```

### Login does not work

For upgraded installs, try:

```text
Username: owner
Passphrase: your existing Aureon passphrase
```

If needed, reset the passphrase from inside the container using the backend auth helper. Do not reset volumes unless you have a backup.

### Cash flow looks too negative

Check:

1. Reporting period is not accidentally set to **All Transactions**.
2. Cash-flow mode is not **Actual Only** when you expected planned remaining values.
3. Credit-card payments are classified as `credit_card_payment`.
4. Internal transfers are classified as `transfer`.
5. Duplicate transactions were not imported.
6. A 90-day import is viewed as **Last 90 Days** or **Period Average**, not as a single current month.

### Docker port conflict

If port `8097` is already in use, update `docker-compose.yml` or stop the process using that port.

### Do not see latest files after copying into Git repo

Run:

```bash
git status
```

If it says the working tree is clean, the source files likely were not copied into the repo. Confirm the source folder contains `docker-compose.yml`, `backend`, `assets`, and `README.md`.

---

## Roadmap

### Delivered

| Version | Codename | Highlights |
|---|---|---|
| v0.7.0 | Nextgen Command Center | Rebrand, app shell, drilldowns, traceability foundation |
| v0.8.0 | Aureon Sentinel | Local recommendation engine, Next Best Dollar, recommendation history |
| v0.8.1 | Navigation Polish | Grouped navigation, Money Map under Data |
| v0.8.2 | Theme Spectrum | Light, dark, Aurora, Nebula, Solar, Graphite |
| v0.8.3 | Premium Layout RBAC | Premium themes, multi-user login, RBAC |
| v0.8.5 | Command Classic RBAC | Restored fixed Command layout while keeping RBAC/themes |
| v0.9.0 | Aureon Horizon | Forecast Lab, 30/90/12-month cash forecast |
| v0.9.1 | Aureon Ledger | Transaction Center, CSV import, merchant/category intelligence |
| v0.9.2 | Aureon Reconcile | Actual-vs-planned cash-flow reconciliation and period controls |

### Recommended next builds

#### v0.9.3-budget-planner-v2

- Monthly budget periods
- Planned vs actual from transactions
- Rollover support
- Category watchlists
- Rebalance budget actions
- Transaction drilldowns from every budget row
- Budget health score

#### v0.9.4-scenario-comparison-lab

- Compare baseline vs alternatives
- Increase TSP contribution scenario
- Extra debt payment scenario
- Delay large purchase scenario
- Reduce spending scenario
- Change income scenario
- Refinance debt scenario
- Side-by-side impact on cash flow, net worth, debt payoff, emergency fund, retirement projection, and risk score

#### v0.9.5-report-builder

- Monthly household finance report
- Net worth report
- Cash-flow report
- Debt report
- Budget report
- Retirement/TSP report
- Goal report
- Data health report
- Print-friendly layouts
- Export-ready summaries

#### v0.9.6-data-quality-fix-center

- Data health issue queue
- Duplicate merge workflow
- Missing-field repair forms
- Stale-balance prompts
- Failed import review
- Data confidence score

#### v1.0.0-aureon-command-release

- Production-demo polish
- Full docs final pass
- Accessibility pass
- Mobile/tablet polish
- Docker/NAS verification
- No dead buttons
- No normal-use console errors
- No NaN/Infinity values
- Demo script and release checklist complete

---

## Repository layout

```text
.
├── assets/
│   ├── app.js
│   └── styles.css
├── backend/
│   ├── app/
│   ├── tests/
│   ├── Dockerfile
│   └── requirements.txt
├── data/
│   ├── seed.js
│   └── seed.json
├── docs/
│   ├── screenshots/
│   ├── ARCHITECTURE.md
│   ├── BACKUP_RESTORE.md
│   ├── DATA_MODEL.md
│   ├── DEMO_SCRIPT.md
│   ├── IMPORT_EXPORT.md
│   ├── PRODUCTION_CHECKLIST.md
│   ├── ROADMAP.md
│   ├── SECURITY.md
│   ├── TEST_PLAN.md
│   └── TRACEABILITY_MODEL.md
├── tests/
│   └── frontend-smoke.mjs
├── .env.example
├── .gitignore
├── docker-compose.yml
├── Dockerfile
├── index.html
├── nginx.conf
├── package.json
└── README.md
```

---

## Git hygiene

Safe to commit:

```text
README.md
CHANGELOG.md
.env.example
docker-compose.yml
backend/
assets/
data/seed.*
docs/
tests/
```

Do not commit:

```text
.env
node_modules/
__pycache__/
.pytest_cache/
*.pyc
*.db
*.sqlite
*.sqlite3
real bank CSV exports
real statements
real backups
```

---

## License and ownership

This is a private/local-first household finance application package prepared for the `echofoxx/AureonFinanceOS` repository. Add a formal license file before making the repository public.
