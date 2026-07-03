# Aureon Finance OS v0.9.2-cashflow-reconciliation

Codename: **Aureon Reconcile**.

Aureon Finance OS is a local-first household finance operating system branched from WealthPath. It combines command-center dashboards, forecast planning, Sentinel recommendations, source-record traceability, RBAC, premium themes, transaction-level financial intelligence, and reconciled actual-vs-planned cash flow.


## What changed in v0.9.2

Aureon Reconcile fixes the transaction double-counting problem. Income, bills, debts, and budgets are treated as the planned model. Transactions are actual posted activity. Cash flow uses actual transactions where available and planned records only where an item has not been matched yet.

New controls are available on Command, Cash Flow, Budget, and Transaction Center:

- **This Month**
- **Last Month**
- **Last 30 Days**
- **Last 90 Days**
- **Year to Date**
- **All Transactions**

Cash-flow modes:

- **Actual + Planned Remaining** — default; uses posted transactions and fills unmatched planned items for the selected month.
- **Actual Only** — only transactions in the selected period.
- **Planned Only** — ignores transactions and uses the recurring plan.
- **Period Average** — monthlyizes selected-period transactions, useful for 90-day imports.

Transactions are classified as income, expense, bill payment, debt payment, credit-card payment, transfer, goal contribution, or exclude. Credit-card payments and internal transfers are not counted as normal spending.

## What changed in v0.9.1

- Added **Transaction Center / Aureon Ledger**.
- Added transaction-level source records to the local-first state model and SQLite backend.
- Added transaction table with date, merchant, normalized merchant, account, category, type, amount, status, and notes.
- Added CSV transaction import workflow in **Data → Transactions**:
  - paste/upload CSV
  - preview rows
  - normalize merchants
  - infer categories
  - detect duplicates
  - apply clean records
- Added merchant normalization and built-in category rules.
- Added spending-by-category and top-merchant analytics.
- Budget Planner now uses transaction actuals when transactions exist.
- Cash Flow, Forecast, AI/Sentinel, and source drilldowns can link to transaction records.
- Added seed transactions for a realistic demo.
- Kept v0.9.0 Forecast Lab, v0.8.5 classic Command layout, RBAC, premium themes, and Money Map under Data.

## Login

Existing upgraded installs use the migrated first user:

```text
Username: owner
Passphrase: your existing Aureon passphrase
```

## Run locally

```bash
cp .env.example .env
# Edit .env and set real values for AUREON_SECRET_KEY and AUREON_DEFAULT_PASSPHRASE.
docker compose down
docker compose up --build
```

Open:

```text
http://localhost:8097
```

## Safe upgrade path

Because each release package is a separate folder, the safest path is:

1. Open the current Aureon version.
2. Export a JSON backup from Settings/Data.
3. Start v0.9.2.
4. Restore the JSON backup.
5. Add or import transactions from **Data → Transactions**.

## Transaction CSV headers

Supported headers include:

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
```

## Roles

- **Admin**: full app access, user management, settings, save/import/export.
- **Power User**: planning, data updates, imports, reports.
- **Basic User**: common household finance updates.
- **View-Only**: dashboards, reports, drilldowns, no save.

## Checks

```bash
python -m py_compile backend/app/*.py
cd backend && python -m pytest tests -q
cd ..
node --check assets/app.js
node tests/frontend-smoke.mjs
```

Docker still needs to be verified in your local Docker environment:

```bash
docker compose config
docker compose up --build
```
