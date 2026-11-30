# PrivLens — Neon PostgreSQL, Caching & Google Gemini Backend Handoff Guide

This guide explains how **user data storage**, **2-tier Neon caching**, and **Google Gemini AI processing** work in PrivLens, and lists the exact steps for the next developer to connect Neon + Firebase + Cloudflare.

---

## 1. Architecture Overview (Zero-Raw-PII Data Flow)

```text
Browser (On-Device)
  ├── Stage 1: Local PDF parsing + Gemini Nano (LanguageModel) + Layer 2 Regex
  ├── Approve-Before-Send Firewall (Zero-Leak Audit)
  └── Sends ONLY AnonymizedLeaseFacts + Authorization: Bearer <token>
         │
         ▼
PrivLens Backend (server.ts — Express / Cloudflare Worker-ready via @neondatabase/serverless)
  ├── 1. Auth Middleware (verifies Firebase ID token or signed session token)
  ├── 2. Server-Side Zero-PII Gate (re-runs auditPayloadForLeaks; rejects raw PII with HTTP 400)
  ├── 3. 2-Tier Cache Lookup:
  │       L1: In-process bounded LRU cache (sub-millisecond)
  │       L2: Neon PostgreSQL `ai_response_cache` (SHA-256 hash key + 24h TTL)
  ├── 4. Google Gemini Processing (@google/genai, server-side only):
  │       Model: `gemini-4-hydrogen` (structured JSON responseSchema, ThinkingLevel.LOW)
  └── 5. Neon Persistence (`renter_profiles`, `saved_anonymized_leases`)
```

### Privacy Guarantee by Schema
Raw lease text, tenant names, SSNs, phone numbers, bank accounts, and street addresses **never leave the browser** and **have no columns in Neon**. The backend enforces `auditPayloadForLeaks` on every write (`POST /api/insights/leases`) and every AI forecast (`POST /api/insights/forecast`) before touching Neon or Gemini.

---

## 2. Connecting Neon PostgreSQL (5-Minute Setup)

1. Go to [https://console.neon.tech](https://console.neon.tech) and create a project (e.g., `privlens-prod`).
2. Open **SQL Editor** in Neon and run the full contents of [`db/neon_schema.sql`](./db/neon_schema.sql).
   - Creates `renter_profiles` (per-user budget, currency, region, language, annual increase assumption).
   - Creates `saved_anonymized_leases` (user-owned anonymized lease snapshots for 12-month cost charts, 3-year predictions, and side-by-side comparison).
   - Creates `ai_response_cache` (shared L2 cache keyed by `SHA-256(model + taskType + canonicalAnonymizedPayload)` with `expires_at` TTL).
3. Copy your pooled Neon connection string (`postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require`).
4. Set environment variables on your server / Cloudflare deployment:
   ```env
   DATABASE_URL="postgresql://..."
   GEMINI_API_KEY="your-gemini-api-key"
   FIREBASE_PROJECT_ID="your-firebase-project-id"
   SESSION_SECRET="optional-32-byte-random-hex"
   ```
5. Restart the server. `server/neonDb.ts` automatically detects `DATABASE_URL` (via `@neondatabase/serverless` over HTTPS, compatible with both Node.js and Cloudflare Workers) and switches from the local preview fallback store to Neon PostgreSQL with **zero code changes**.

> **Security Note:** Every SQL statement in `server/neonDb.ts` uses parameterized tagged templates (`sql\`...\``) from `@neondatabase/serverless`, and every read/delete is strictly scoped by `user_id = ${authUser.uid}`.

---

## 3. How 2-Tier Caching Works (Memory + Neon)

When a signed-in user requests a Gemini Negotiation & Savings Brief (`POST /api/insights/forecast`):

1. **Canonical Keying:** The server hashes `{ model: 'gemini-4-hydrogen', task: 'negotiation_brief', factsSummary, breakdown, forecast, language }` using SHA-256.
2. **L1 Cache (In-Memory LRU):** Checked first (`server/aiBackend.ts`). Instant hit (`<1 ms`), bounded to 100 entries.
3. **L2 Cache (Neon `ai_response_cache`):** On L1 miss, queries:
   ```sql
   SELECT response_json FROM ai_response_cache
   WHERE cache_key = $1 AND expires_at > NOW();
   ```
   On hit, increments `hit_count`, backfills L1, and returns immediately without consuming Gemini quota!
4. **Live Gemini Call + Write-Through:** On L2 miss, calls `gemini-4-hydrogen`, validates the structured JSON, writes to both L1 and Neon (`expires_at = NOW() + INTERVAL '24 hours'`), and returns to the client.
5. **Cleanup:** Expired rows are ignored on read (`expires_at > NOW()`) and opportunistically pruned; you may also schedule `DELETE FROM ai_response_cache WHERE expires_at < NOW();` nightly in Neon.

---

## 4. Google Gemini Model Selection Matrix

| Stage / Feature | Where It Runs | Model | Why This Model |
| :--- | :--- | :--- | :--- |
| **Stage 1: Raw PII Redaction** | Browser (On-Device Only) | Chrome Built-in **Gemini Nano** + Layer 2 Regex | Zero bytes of raw PII leave the device. |
| **Stage 2: Clause Review (Client Hybrid)** | Firebase AI Logic (`PREFER_IN_CLOUD`) | `gemini-4-hydrogen` | Fast, accurate plain-language explanation with structured JSON. |
| **Stage 2: Per-Clause Read-Aloud Audio** | Firebase AI Logic | `gemini-3.8-flash-lite-tts` | High-throughput, calm natural TTS in EN/ES/FR. |
| **Vault: Negotiation & Savings Brief** | Backend (`server.ts` → `@google/genai`) | `gemini-4-hydrogen` (`ThinkingLevel.LOW`) | Low-latency structured `responseSchema` advice, cached in Neon for 24h. |

All Gemini calls enforce neutral informational wording (no legal advice, no "safe"/"illegal" verdicts) and run server-side with `process.env.GEMINI_API_KEY` (never exposed to browser bundles).

---

## 5. Verifying Neon After Connecting

Run these quick read-only checks in Neon SQL Editor after signing in and saving a lease:

```sql
SELECT user_id, display_name, target_monthly_budget, updated_at FROM renter_profiles;
SELECT id, label, monthly_rent, security_deposit, flag_count FROM saved_anonymized_leases;
SELECT task_type, model_name, hit_count, expires_at FROM ai_response_cache;
```

---

## 6. Deploying Live to Cloudflare Pages (Ready Out of the Box)

This repository includes a matching Cloudflare Pages Functions edge backend (`functions/api/[[route]].ts`) and HTTP security headers (`public/_headers`) so all `/api/insights/*` endpoints run natively on Cloudflare alongside the Vite frontend.

1. In **Cloudflare Dashboard → Workers & Pages → Create → Pages**, connect your repository.
2. Configure build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Add these **Environment Variables / Secrets** in Cloudflare Pages Settings:
   - **Server Secrets (Cloudflare Pages Functions):**
     - `DATABASE_URL` — Neon pooled PostgreSQL connection string (`?sslmode=require`)
     - `GEMINI_API_KEY` — Server-side Google Gemini API key
     - `FIREBASE_WEB_API_KEY` — Firebase Web API key (strictly enforces verified Firebase Auth ID tokens on all `/api/insights/*` routes and disables preview session minting)
   - **Frontend Build Variables (Vite):**
     - `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`
     - `VITE_FIREBASE_RECAPTCHA_SITE_KEY` *(required for production App Check; register the Cloudflare Pages hostname in Firebase App Check)*
4. Deploy and check `GET https://<your-domain>/api/health` to confirm:
   `{"ok":true,"runtime":"cloudflare_pages_functions","storage":"neon_postgres","authMode":"firebase_verified","geminiConfigured":true}`
