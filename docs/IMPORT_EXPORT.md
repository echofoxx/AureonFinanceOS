# Import and Export

## JSON

Aureon supports full JSON export/restore through Data Workspace and Settings.

## Credit account import

Data → Credit Report supports pasted/uploaded JSON or CSV credit tradelines with fields such as:

```text
creditor, accountType, balance, creditLimit, apr, minimumPayment, status, openedDate
```

Imported credit accounts can be applied to Debt Accounts.

## TSP market import

Data → Allocation supports TSP market CSV import. Imported fund prices feed the TSP Fund Performance dashboard chart.

## Future roadmap

- Import preview before apply.
- Duplicate detection UI.
- Transaction CSV import.
- Rollback for failed imports.
- Versioned backup migrations.
