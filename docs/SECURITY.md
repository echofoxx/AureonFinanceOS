# Security

Aureon is local-first and private by default.

## Current controls

- Passphrase login.
- PBKDF2 passphrase hashing.
- Signed session cookie.
- Configurable secure cookie mode for HTTPS deployments.
- Default-secret detection exposed in `/api/health` and shown in the UI.
- AI provider API key encrypted at rest using a key derived from `AUREON_SECRET_KEY`.
- Optional CORS allow-list.
- State payload validation for debt-to-asset referential integrity.
- No external AI calls unless a provider is configured by the user.

## Required production steps

1. Copy `.env.example` to `.env`.
2. Set a long random `AUREON_SECRET_KEY`.
3. Set a unique `AUREON_DEFAULT_PASSPHRASE` before first boot.
4. Change the passphrase inside the app after first login.
5. Use HTTPS and `AUREON_COOKIE_SECURE=true` for non-LAN deployments.
6. Keep backups encrypted if they contain real household data.

## Legacy compatibility

Legacy `WEALTHPATH_*` variables remain accepted as fallbacks to simplify migration.
