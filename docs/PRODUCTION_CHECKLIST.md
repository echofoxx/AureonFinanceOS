# Production Demo Checklist

## Before demo

- [ ] Set real `.env` values.
- [ ] Change default passphrase.
- [ ] Run backend tests.
- [ ] Run frontend smoke test.
- [ ] Confirm Docker starts cleanly.
- [ ] Confirm login/logout.
- [ ] Confirm Command dashboard loads.
- [ ] Confirm recommendation drawer opens.
- [ ] Confirm accept/snooze/dismiss persists.
- [ ] Confirm export/restore works.
- [ ] Confirm no normal-use console errors.

## Commands

```bash
python -m py_compile backend/app/*.py
cd backend && python -m pytest tests -q
cd ..
node --check assets/app.js
npm install
node tests/frontend-smoke.mjs
docker compose down
docker compose up --build
```

## v0.8 demo focus

- Aureon Sentinel recommendation center.
- Next Best Dollar routing.
- Recommendation detail drawer.
- Source traceability.
- Persisted action history.
