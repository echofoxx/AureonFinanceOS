# Aureon Finance OS Roadmap

This roadmap tracks the evolution of Aureon Finance OS from a WealthPath branch into a local-first household finance operating system.

## Delivered releases

### v0.7.0-nextgen-command-center — delivered

- Rebrand from WealthPath to Aureon Finance OS.
- Next-generation command-center shell.
- Universal detail drawer.
- Explain Calculation panels.
- Source-record links.
- Data Health v1.
- Deep workspaces for Money Map, Cash Flow, Budget, Debt, Goals, Retirement, Forecast, Scenarios, AI Coach, Reports, Data, and Settings.

### v0.8.0-intelligence-engine — delivered

Codename: **Aureon Sentinel**

- Local deterministic recommendation engine.
- Recommendation priority scoring.
- Next Best Dollar routing plan.
- Recommendation detail drawer with why/logic/source/calculation/action.
- Accept / snooze / dismiss controls.
- Persisted recommendation actions and history.

### v0.8.1-navigation-polish — delivered

- Consolidated top navigation into grouped menus.
- Moved Money Map under Data.
- Added Data Workspace shortcut to Money Map.
- Preserved all existing routes and drilldowns.

### v0.8.2-theme-spectrum — delivered

- Added multiple selectable visual themes beyond light/dark.
- Added Light, Dark, Aurora, Nebula, Solar, and Graphite.
- Added color-aware theme toggle with icon, palette swatches, label, and persistence.

### v0.8.3-premium-layout-rbac — delivered

- Added Cosmic Artistry, Deep Vintage Mood, and Metallic Chic themes.
- Added multi-user login.
- Added Admin, Power User, Basic User, and View-Only roles.
- Added Settings → Users and roles.
- Added backend RBAC enforcement.

### v0.8.5-command-classic-rbac — delivered

- Restored the simpler v0.8.2 fixed Command page layout.
- Kept RBAC, multi-user login, premium themes, grouped navigation, and Money Map under Data.

### v0.9.0-forecast-lab — delivered

Codename: **Aureon Horizon**

- Added Forecast Lab.
- Added 30-day, 90-day, and 12-month forecasts.
- Added cash-balance projection, zero-line risk, forecast KPIs, money calendar, monthly forecast table, risk panel, and assumptions panel.

### v0.9.1-transaction-center — delivered

Codename: **Aureon Ledger**

- Added Transaction Center.
- Added CSV transaction import with preview.
- Added merchant normalization and category inference.
- Added duplicate detection.
- Added transaction persistence in SQLite and JSON backup/restore.
- Added transaction-backed budget actuals.

### v0.9.2-cashflow-reconciliation — delivered

Codename: **Aureon Reconcile**

- Added actual-vs-planned reconciliation.
- Added reporting period selector.
- Added cash-flow modes.
- Added transaction treatment classification.
- Fixed double-counting between imported transactions and planned income/bills/debt payments.
- Fixed multi-month import distortion by using selected periods and period averages.

## Recommended next releases

### v0.9.3-budget-planner-v2

- Monthly budget periods.
- Planned vs actual from transactions.
- Rollover support.
- Category watchlists.
- Overspending alerts.
- One-click budget rebalance recommendations.
- Transaction drilldowns from every budget row.
- Budget health score.

### v0.9.4-scenario-comparison-lab

- Baseline vs alternative scenarios.
- Increase TSP contribution.
- Extra debt payment.
- Delay large purchase.
- Reduce discretionary spending.
- Increase income.
- Refinance debt.
- Change investment return.
- Build emergency fund faster.
- Compare impact on cash flow, net worth, debt payoff date, interest saved, emergency fund, TSP projection, and risk score.

### v0.9.5-report-builder

- Monthly household finance report.
- Net worth report.
- Cash-flow report.
- Debt report.
- Budget report.
- Retirement/TSP report.
- Goal report.
- Data health report.
- Print-friendly report view.
- Export-ready summaries.

### v0.9.6-data-quality-fix-center

- Data health issue queue.
- Duplicate merge workflow.
- Missing-field repair forms.
- Stale-balance prompts.
- Invalid percentage repair.
- Failed import review.
- Data confidence score.

### v1.0.0-aureon-command-release

- Production-demo polish.
- Full docs final pass.
- Accessibility pass.
- Mobile/tablet polish.
- Docker/NAS validation.
- No fake buttons or dead links.
- No normal-use console errors.
- No NaN/Infinity values.
- Demo script and production checklist complete.
