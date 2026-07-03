# Traceability Model

Aureon uses a consistent drilldown path:

```text
KPI / chart / recommendation / alert
  → detail drawer
  → formula and logic
  → source records
  → related records
  → recommended actions
  → Data Workspace edit path
```

## v0.8 Recommendation traceability

Every Aureon Sentinel recommendation exposes:

- why it was generated
- deterministic rule/logic
- priority score
- confidence level
- linked calculation
- source records
- action controls

Recommendation actions are persisted and visible in AI Coach history.
