# PrivLens Neon backend

PrivLens uses Firebase Authentication for identity, Cloudflare Pages Functions for authenticated API routes, and Neon Postgres for opt-in anonymized lease snapshots, renter preferences, and aggregate AI diagnostics.

## Data boundaries

- Raw lease text and uploaded files stay in browser memory and are never written to Neon.
- Saved leases contain the renter-approved anonymized facts and redacted excerpts.
- Diagnostics store only daily counts grouped by event, inference source, and safe error category. They do not store Firebase UIDs, email addresses, prompts, request bodies, or lease content.
- Firebase AI Logic is called from the web client with App Check. No server-side Gemini API key is required.

## Schema

Use the pooled `DATABASE_URL` for application requests. The `20261130_ai_diagnostics.sql` migration has been applied to the existing PrivLens Neon project and verified. For a fresh deployment, apply migrations from `db/migrations/` to an isolated Neon branch first, compare the schema, then apply the reviewed additive migration to production. The diagnostics table retains at most 90 days of aggregate rows.

The complete initial schema is in `db/neon_schema.sql`. The active app requires `renter_profiles`, `saved_anonymized_leases`, and `ai_diagnostics_daily`.

## Cloudflare Pages configuration

Configure these server-side values in the `privlens` Pages project:

- `DATABASE_URL`: pooled Neon connection string.
- `FIREBASE_WEB_API_KEY`: Firebase Web API key used to verify Firebase ID tokens for API routes.
- `PRIVLENS_ADMIN_EMAILS`: comma-separated Firebase Auth email allowlist for `/admin/diagnostics`.

Configure the Vite `VITE_FIREBASE_*` values at build time, including the reCAPTCHA Enterprise site key for App Check. Admin checks happen in the API, so hiding the dashboard link is not the access control.

## Diagnostics API

- `POST /api/diagnostics/events` accepts only predefined event/source/error enums. It requires a valid Firebase ID token and is rate limited.
- `GET /api/admin/diagnostics` requires a valid Firebase ID token whose verified email appears in `PRIVLENS_ADMIN_EMAILS`.
- Events are aggregated by date. The only supported reporting window is the most recent 30 days; stale rows are pruned after 90 days.

## Verification

`GET /api/health` reports Cloudflare Pages, Neon storage, Firebase-verified auth, Firebase AI Logic, and the App Check requirement. It does not reveal connection strings or model-provider credentials.
