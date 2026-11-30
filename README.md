# PrivLens — Privacy-First Hybrid AI Rental Lease Interpreter

Built for **#BuildHybridAI 2026** using **Firebase AI Logic Hybrid Inference**.

PrivLens helps renters understand dense rental leases in plain language (**English, Español, and Français**) without ever uploading raw personal lease documents to the cloud.

---

## Why Hybrid AI? (Two-Stage Privacy Firewall)

1. **Stage 1 — Strictly On-Device Redaction (`InferenceMode.ONLY_ON_DEVICE` + Deterministic Regex):**
   - Accepts pasted text or **100% client-side `.pdf` / `.txt` uploads** (parsed locally in-browser via a bundled `pdfjs-dist` worker — no file upload to any server).
   - Runs **Gemini Nano** locally inside Chrome Desktop (v139+) via the Firebase AI Logic Web SDK (`firebase/ai`) or Chrome Prompt API (`LanguageModel`) with paragraph-aware chunking and warm session cloning.
   - Always runs a **Layer 2 deterministic regex pass** afterward to catch SSNs, UK National Insurance Numbers, emails, US/international phone numbers, bank/account numbers, street addresses, PO boxes, DOBs, ZIP codes, and labeled names.
   - Users inspect inline highlighted tokens (`[NAME_1]`, `[SSN_1]`, `[ADDRESS_1]`), manually add missed redactions or restore false positives, and inspect the **exact compact anonymized JSON payload** before anything leaves their browser.
   - A live **Zero-Leak Audit** (plus a hard runtime leak gate in Stage 2) verifies 0 raw PII patterns or unredacted surnames appear in the outbound JSON before enabling the approval button, and reports live Stage 1 external network calls (`0`).

2. **Stage 2 — Approved Facts through Firebase AI Logic (`InferenceMode.PREFER_ON_DEVICE`) + Per-Clause Audio:**
   - Only compact structured JSON facts (monthly rent, deposit, multi-currency `$`/`£`/`€`/`CA$`, lease term, notice period, late fee, anonymized clause snippets) are sent after explicit user approval.
   - Tries Gemini Nano on-device first; if unavailable, falls back through **Firebase AI Logic** with App Check. Cloud requests use only the exact approved facts JSON. The same Firebase AI Logic integration generates the optional negotiation brief.
   - Findings include source quotes and an explicit quote-match/review indicator. Users can export an opt-in evidence pack containing only anonymized excerpts, questions, and inference details.
   - **Gemini Native Audio TTS** (`gemini-3.8-flash-lite-tts` with calm Director's Notes) supports accessible per-clause read-aloud.
   - Works gracefully even when offline or when Gemini Nano is unavailable, with an automatic region-aware local deterministic fallback and browser Web Speech API slow-paced audio (`0.78x`).

---

## Setup Instructions

### 1. Install Dependencies & Run Locally

```bash
npm install
npm run dev
```

Run all pure logic unit tests (redaction, leak audit, Nano engine, structured extraction, EN/ES/FR grounding, renter tools):

```bash
npx tsx --test src/lib/*.test.ts src/landing/data/demoLease.test.ts
```

### 2. Enable Chrome On-Device Gemini Nano (Chrome Desktop v139+)

1. Open Chrome Desktop v139 or newer (`chrome://settings/help`).
2. Navigate to `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and set it to **Enabled**.
3. Relaunch Chrome.
4. Open PrivLens and click **Prepare On-Device Nano** in Step 1 (triggered from a user gesture to call `model.initializeDeviceModel()`).

> Note: If opened in a browser without Gemini Nano, PrivLens still protects privacy locally using Layer 2 deterministic regex redaction + Approve-Before-Send + offline/cloud fallback.

### 3. Configure Firebase AI Logic and App Check

In the Firebase Console, open **AI Services → AI Logic → Get started** and select **Gemini Developer API**. This provisions the Firebase AI Logic provider configuration required by the client SDK. Register the web app with App Check using reCAPTCHA Enterprise and add the production domain to the reCAPTCHA key's allowed domains.

Authentication providers are managed in `firebase.json`: Email/Password and Google Sign-In are enabled for the production project. Apply provider changes with `npx firebase-tools deploy --only auth --project privlens-2026-gracy769`.

Copy `.env.example` to `.env.local` and replace the `$API_KEY` placeholders with your Firebase Web App credentials from **Project settings → Your apps**:

```env
VITE_FIREBASE_API_KEY="$API_KEY"
VITE_FIREBASE_AUTH_DOMAIN="$API_KEY"
VITE_FIREBASE_PROJECT_ID="$API_KEY"
VITE_FIREBASE_STORAGE_BUCKET="$API_KEY"
VITE_FIREBASE_MESSAGING_SENDER_ID="$API_KEY"
VITE_FIREBASE_APP_ID="$API_KEY"
VITE_FIREBASE_RECAPTCHA_SITE_KEY="$API_KEY"
VITE_FIREBASE_APPCHECK_DEBUG="false"
```

**Important (App Check Enforcement — Nov 2, 2026):**
- For production hosting on Cloudflare Pages, register the web app with **reCAPTCHA Enterprise** under **Firebase Console → Security → App Check** and set the same site key in `VITE_FIREBASE_RECAPTCHA_SITE_KEY`.
- For local `localhost` testing, set `VITE_FIREBASE_APPCHECK_DEBUG="true"` in `.env` (never commit `.env` or debug tokens), copy the debug token printed by Firebase in DevTools Console, and register it under **App Check → Apps → Manage debug tokens**.

---

## Deploying to Cloudflare Pages

This repo includes Cloudflare Pages Functions in `functions/`, Pages settings in `wrangler.toml`, and a SPA fallback in `public/_redirects`.

Build with the Firebase values available to Vite, then upload the built site with Wrangler:

```bash
npm run build
npx wrangler pages deploy dist --project-name privlens --branch main
```

Set the Pages Function secrets `DATABASE_URL`, `FIREBASE_WEB_API_KEY`, and `PRIVLENS_ADMIN_EMAILS` in Cloudflare. `DATABASE_URL` must be the pooled Neon connection string. `PRIVLENS_ADMIN_EMAILS` is a comma-separated allowlist for `/admin/diagnostics`. All generative AI features use Firebase AI Logic from the client and require App Check; no server-side Gemini API key is used.

Run the additive migration in `db/migrations/20261130_ai_diagnostics.sql` against the Neon branch before deploying this version. The admin diagnostics page shows 30-day aggregate counts only; it never stores account IDs, prompts, or lease data.

---

## Privacy & Safety Precautions

- **Zero Raw-Text Logging:** Raw lease text is never sent to Firestore, analytics, or `console.log`.
- **Strict Security Headers (`public/_headers`):** Enforces Content-Security-Policy (CSP), HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, and restrictive `Permissions-Policy` on Cloudflare Pages.
- **No Default Lease Storage:** Raw lease text is never stored. Signing out or clicking **Delete Everything** wipes all in-memory Nano/AI caches, saved anonymized summaries, and local checklist data immediately.
- **Not Legal Advice:** All outputs are labeled as *"Things to check — General informational guide only, not legal advice"* both visually and verbally in audio playback.

---

## License

Apache License 2.0 — see [LICENSE](./LICENSE).
