# PrivLens — Privacy-First Hybrid AI Rental Lease Interpreter

Built for **#BuildHybridAI 2026** using **Firebase AI Logic Hybrid Inference**.

PrivLens helps renters understand dense rental leases in plain language (**English, Español, and Français**) without ever uploading raw personal lease documents to the cloud.

---

## Why Hybrid AI? (Two-Stage Privacy Firewall)

1. **Stage 1 — Strictly On-Device Redaction (`InferenceMode.ONLY_ON_DEVICE` + Deterministic Regex):**
   - Runs **Gemini Nano** locally inside Chrome Desktop (v139+) via the Firebase AI Logic Web SDK (`firebase/ai`).
   - Always runs a **Layer 2 deterministic regex pass** afterward to catch SSNs, emails, phone numbers, bank/account numbers, street addresses, ZIP codes, and labeled names.
   - Users inspect inline highlighted tokens (`[NAME_1]`, `[SSN_1]`, `[ADDRESS_1]`), manually add missed redactions or restore false positives, and inspect the **exact compact anonymized JSON payload** before anything leaves their browser.
   - A live **Zero-Leak Audit** verifies 0 raw PII patterns appear in the outbound JSON before enabling the approval button.

2. **Stage 2 — Approved Facts to Cloud Gemini (`InferenceMode.PREFER_IN_CLOUD`) + Per-Clause Audio:**
   - Only compact structured JSON facts (monthly rent, deposit, lease term, notice period, late fee, anonymized clause snippets) are sent after explicit user approval.
   - Uses **Firebase AI Logic** (`gemini-3.8-flash`) for plain-language explanations, grounded clause quotes, ready-to-send landlord questions, and **Gemini Native Audio TTS** (`gemini-3.1-flash-tts-preview` with calm Director's Notes) for accessible per-clause read-aloud.
   - Works gracefully even when offline or when Gemini Nano is unavailable, with an automatic local deterministic fallback and browser Web Speech API slow-paced audio (`0.78x`).

---

## Setup Instructions

### 1. Install Dependencies & Run Locally

```bash
npm install
npm run dev
```

Run pure logic unit tests (redaction, leak audit, structured extraction, EN/ES/FR grounding):

```bash
npx tsx --test src/lib/redaction.test.ts src/lib/leaseAnalyzer.test.ts
```

### 2. Enable Chrome On-Device Gemini Nano (Chrome Desktop v139+)

1. Open Chrome Desktop v139 or newer (`chrome://settings/help`).
2. Navigate to `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` and set it to **Enabled**.
3. Relaunch Chrome.
4. Open PrivLens and click **Prepare On-Device Nano** in Step 1 (triggered from a user gesture to call `model.initializeDeviceModel()`).

> Note: If opened in a browser without Gemini Nano, PrivLens still protects privacy locally using Layer 2 deterministic regex redaction + Approve-Before-Send + offline/cloud fallback.

### 3. Connect Your Firebase Project & App Check (Replace `$API_KEY`)

Copy `.env.example` to `.env` and replace the `$API_KEY` placeholders with your Firebase Web App credentials from the Firebase Console (**AI Services → AI Logic → Get Started**):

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
- For production hosting on Cloudflare Pages, register your domain with **reCAPTCHA Enterprise** under **Firebase Console → Security → App Check** and paste the site key into `VITE_FIREBASE_RECAPTCHA_SITE_KEY`.
- For local `localhost` testing, set `VITE_FIREBASE_APPCHECK_DEBUG="true"` in `.env` (never commit `.env` or debug tokens), copy the debug token printed by Firebase in DevTools Console, and register it under **App Check → Apps → Manage debug tokens**.

---

## Deploying to Cloudflare Pages

This repo includes `public/_redirects` and `public/_headers` for zero-config Cloudflare Pages deployment:

1. Push this repository to GitHub (public, with the included Apache 2.0 `LICENSE`).
2. In **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**.
3. Configure build settings:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. Add your `VITE_FIREBASE_*` environment variables under **Settings → Environment Variables**.
5. Deploy!

---

## Privacy & Safety Precautions

- **Zero Raw-Text Logging:** Raw lease text is never sent to Firestore, analytics, or `console.log`.
- **No Default Storage:** Nothing is saved to browser storage unless the user explicitly opts in to save the *anonymized summary only*. Clicking **Delete Everything** wipes all state and local storage immediately.
- **Not Legal Advice:** All outputs are labeled as *"Things to check — General informational guide only, not legal advice"* both visually and verbally in audio playback.

---

## License

Apache License 2.0 — see [LICENSE](./LICENSE).
