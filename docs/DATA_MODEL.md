# Data Model

The model is a local household finance graph.

## Core records

- Profile
- TSP settings
- Income streams
- Bills
- Budget categories
- Discretionary funds
- Assets
- Debts
- Large purchases
- TSP allocation
- Credit accounts
- Credit report metadata
- Scenario board items
- Saved scenarios
- Net worth history
- Audit log
- AI provider settings

## v0.8 recommendation records

### recommendationActions

Stored as a dictionary in frontend state and as `recommendation_actions` rows in SQLite.

```json
{
  "reco-route-surplus": {
    "status": "accepted",
    "at": "2026-07-03T10:00:00Z",
    "title": "Assign the monthly surplus",
    "category": "Next Best Dollar"
  }
}
```

### recommendationHistory

Append-style user action history retained for recent actions.

```json
[
  {
    "id": "reco-route-surplus",
    "status": "accepted",
    "at": "2026-07-03T10:00:00Z",
    "title": "Assign the monthly surplus",
    "category": "Next Best Dollar"
  }
]
```

## Relationship model

- Debts can link to assets through `securedByAssetId`.
- TSP settings link to retirement asset calculations.
- Budget, bills, funds, debts, and income link into cash-flow calculations.
- Recommendations link to the node/source section that generated them.

## v0.9.1 Transaction model

Aureon Ledger adds transaction-level source records:

```text
transactions[]
  id
  date
  merchant
  normalizedMerchant
  account
  category
  type: Expense | Income | Transfer | Adjustment
  amount
  status: Posted | Pending | Ignored
  notes
  source
  createdAt
  updatedAt
```

Relationships:

- Transactions feed Budget actuals by category.
- Transactions feed merchant analytics and Sentinel recommendations.
- Transactions are source records for Cash Flow, Forecast, Reports, and Data Health.
- CSV import preview uses a duplicate key of date + normalized merchant + amount + account.


## v0.9.2 Cash-flow reconciliation model

Aureon treats recurring records and transactions differently:

- Income, bills, debt payments, discretionary funds, and budget categories are the **planned financial model**.
- Transactions are the **actual posted ledger**.
- Reconciliation connects the two so the same real-world event is counted once.

Derived transaction treatments:

```text
income
expense
bill_payment
debt_payment
credit_card_payment
transfer
goal_contribution
exclude
```

The app does not require new database columns for treatment in this release. Treatment is derived from merchant, normalized merchant, category, type, amount, status, and the planned records.

Default cash-flow rule:

```text
Transactions are truth for the past/current period.
Recurring records are the model for the future or unmatched remaining items.
Reconciliation prevents double counting.
```
