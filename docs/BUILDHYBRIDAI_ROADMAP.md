# PrivLens: #BuildHybridAI feature and submission plan

The [#BuildHybridAI 2026 brief](https://firebasehybridaihackathon.devpost.com/) asks for an app that runs prompts on-device when a local model is available and falls back to cloud AI through Firebase AI Logic. It accepts Web/Chrome, Android, or iOS projects. Firebase AI Logic and App Check are required; a public source repository with an open-source license, a working demo video of no more than three minutes, and a written project description are also required.

## Submission blockers

1. **Capture a real supported-device demo.** Run PrivLens in supported desktop Chrome with Gemini Nano 4 available. Show Stage 1 on-device, then approve only the anonymized facts and show Stage 2 through Firebase AI Logic. The in-app test browser previously used the regex fallback, so it did not prove the Nano path.
2. **Prepare the repository for judging.** The Devpost rules require a public repository and detectable open-source license. The repo has an Apache-2.0 license but is currently private. Review repository history and configuration for secrets before changing visibility.
3. **Prepare submission media and copy.** Record a public YouTube demo under three minutes, in English or with English subtitles; write the project description explaining the renter problem, privacy boundary, Firebase AI Logic use, and what was built during the hackathon.
4. **Keep the runtime proof visible.** The demo and submission should show a real Firebase AI Logic call and App Check protection. Naming Firebase in documentation alone does not satisfy the runtime requirement.

## Product improvements to prioritize

### P0 — Trustworthy hybrid behavior

- Make the active inference source explicit in the UI: Gemini Nano on-device, Firebase AI Logic cloud, or deterministic local fallback.
- Never label regex fallback as Gemini Nano. Keep the private on-device step available when Nano is absent, and explain when cloud analysis must wait for approval or connectivity.
- Keep raw lease text out of network requests. Show the exact outbound anonymized payload and the audit result before cloud submission.
- Keep the savings brief transparent: totals must equal displayed item estimates, estimates must be capped by known annual costs, and unquantifiable savings must not be presented as guaranteed dollar claims.
- Keep the required hybrid lease-analysis path on Firebase AI Logic. The optional server-side negotiation brief currently uses the Google GenAI API directly; move it to Firebase AI Logic or clearly identify it as an auxiliary path that is not the hackathon's hybrid-inference proof.

### P1 — Make lease findings easier to trust and use

- Ground each finding in a quoted lease section and separate extracted facts from model interpretation and negotiation suggestions.
- Add a small confidence/uncertainty indicator for ambiguous OCR, missing amounts, or clauses that need human review.
- Expand redaction regression cases for postal codes, account numbers, international formats, and names that appear in unusual layouts.
- Make offline/online behavior testable with a clear retry state; preserve the approved payload so a user can retry without re-uploading or exposing raw text.
- Keep Spanish and French explanations aligned with English output, including accessible read-aloud and keyboard navigation.

### P2 — Extend reach after the Web demo is solid

- Consider Android or iOS only after the Web/Chrome demo is reliable. The brief says multi-platform apps receive strong consideration, but a strong single-platform app remains eligible.
- Add optional exportable, user-controlled evidence packs (redacted clauses, questions, and dates) without storing raw leases by default.
- Add quota/error monitoring and a small operational dashboard so failures, App Check rejections, and model fallbacks can be diagnosed before judging.

## Already implemented

- Browser-side redaction with a deterministic PII pass and an approval step before Firebase AI Logic cloud analysis.
- Firebase Authentication, enforced App Check, a Neon-backed account vault, cost/renewal visuals, a landlord letter builder, and a move-in checklist.
- Cloudflare Pages deployment and an API health route.
- ZIP-code redaction regression coverage and a live privacy demo that masks the full sample address.

## Current validation gaps

- The hosted app has not yet been demonstrated in a Chrome installation where Gemini Nano 4 is available.
- Repository visibility, video publication, and the Devpost submission form remain entrant actions.
- Model-generated legal context and savings estimates should be treated as general, conditional guidance; keep the product clear that it is not legal advice.
