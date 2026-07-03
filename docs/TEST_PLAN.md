# Test Plan

## Automated checks

```bash
python -m py_compile backend/app/*.py
cd backend && python -m pytest tests -q
cd ..
node --check assets/app.js
npm install
node tests/frontend-smoke.mjs
docker compose config
docker compose down
docker compose up --build
```

## Verified for v0.8.2

- Python compile passed.
- JavaScript syntax check passed.
- Backend tests: 14 passed.
- Frontend smoke test: all checks passed.

## v0.8-specific checks

- Recommendation engine renders active recommendations.
- Next Best Dollar appears in dashboard/coach.
- Recommendation click opens Sentinel detail drawer.
- Recommendation action/history persists through backend state round trip.
- No console errors during smoke-test walk.

## Manual smoke test

1. Log in.
2. Open Command dashboard.
3. Click Net Worth, Cash Flow, TSP, Emergency Fund, and Debt-to-Income cards.
4. Inspect Next Best Dollar routes.
5. Open AI Coach.
6. Inspect Aureon Sentinel recommendation center.
7. Click a recommendation.
8. Accept, snooze, or dismiss it.
9. Confirm action history updates.
10. Export JSON backup.
11. Restore JSON backup.
12. Test mobile-width layout.

## v0.8.2 theme checks

- Confirm theme toggle shows an icon, palette swatches, and active theme label.
- Click the theme toggle repeatedly and confirm it cycles through Light, Dark, Aurora, Nebula, Solar, and Graphite.
- Refresh the browser and confirm the selected theme persists.
- Confirm charts, cards, drawers, Money Map overlays, and nav states remain readable in each theme.


## v0.8.1 navigation checks

- Confirm Money Map appears under Data menu.
- Confirm the top-level menu is consolidated and does not require horizontal scrolling on normal desktop/tablet width.
- Confirm Plan submenu routes to Cash Flow, Budget, Debt, Goals, Retirement, Forecast, and Scenarios.
- Confirm Intelligence submenu routes to AI Coach/Sentinel and Reports.
- Confirm Data Workspace has a View Money Map action.

## v0.9.1 Transaction Center test additions

Automated smoke checks verify:

- Transaction Center renders.
- Data Workspace includes a Transactions section.
- CSV transaction import panel is present.
- A pasted CSV row previews successfully.
- Merchant normalization recognizes Walmart.

Manual test:

1. Import a CSV with two clean records and one duplicate.
2. Confirm duplicate is skipped.
3. Confirm transactions persist after refresh/login.
4. Confirm Budget actuals change from transaction totals.
5. Confirm View-Only users cannot save imported transactions.


## v0.9.2 Reconciliation tests

- Verify current month selector only uses current-month transactions.
- Verify Last 90 Days monthlyizes transaction totals.
- Verify bill transaction plus planned bill is counted once.
- Verify debt payment transaction plus planned debt payment is counted once.
- Verify credit-card payments are treated as credit_card_payment and not normal spending.
- Verify transfers are excluded from normal expense totals.
- Verify Reconciliation panel shows matched income, bills, and debt payments.
