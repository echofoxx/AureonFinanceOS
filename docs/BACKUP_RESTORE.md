# Backup and Restore

Aureon supports user-owned data through JSON export and restore.

## Export

From Data Workspace or Settings:

```text
Export JSON backup
```

The exported file includes the frontend state contract: profile, TSP settings, income, bills, budget, funds, debts, assets, purchases, allocation, credit accounts, AI metadata, audit log, net-worth history, and scenarios.

## Restore

From Data Workspace or Settings:

```text
Restore JSON
```

The file is parsed, normalized, saved locally, and synced to the backend when available.

## Rollback guidance

Before restoring a major backup, export the current state first. If a restore is wrong, import the previous export.

## Database backup

For Docker volumes, back up the `aureon-db` volume or copy `/data/aureon.db` from the API container.
