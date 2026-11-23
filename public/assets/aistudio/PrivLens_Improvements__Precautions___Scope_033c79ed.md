# PrivLens: Improvements, Precautions & Scope

A privacy-first lease interpreter for #BuildHybridAI 2026, narrowed to **rental leases**. Gemini Nano (on-device) extracts and redacts; only anonymized facts go to cloud Gemini via Firebase AI Logic.

## Improvements

### 1. Make the privacy firewall visible

This is the main selling point, so show it, don't claim it.

- A "what leaves your device" screen showing the exact redacted payload, with an approve button before any cloud call.
- Highlight redacted spans inline (e.g. `[NAME_1]`, `[ADDRESS_1]`) so people can see what was removed.
- Let users manually add or remove redactions, because the model will miss things.

### 2. Two-layer redaction

Nano extracts and redacts, then a deterministic regex pass runs after it for SSNs, phone numbers, emails, account numbers and ZIPs. Never rely on the LLM alone for this.

### 3. Pass facts to the cloud, not text

Instead of sending a redacted lease, send structured JSON: rent amount, deposit, term, notice period, fees, clause categories. It's smaller, safer and cheaper, and it makes the privacy story stronger.

### 4. Ground every flag in the document

Each red flag card should quote or point to the clause it came from, so users can verify it. This reduces the hallucination risk a lot.

### 5. Give actions, not just summaries

Each flag gets a "what to ask your landlord" line with a ready-to-send question. That moves it from a reader to a tool people actually use.

### 6. Language and audio done properly

- Let the user pick their language once.
- Offer slow-paced audio.
- Add a per-clause "read this one aloud" button, which works better for low-literacy and elderly users than one long narration.

### 7. Show hybrid working

A small status indicator ("Running on-device" / "Using cloud") plus a visible fallback when Nano isn't available. Judges score your use of hybrid inference, so make it obvious.

## Precautions

### Accuracy and safety

- Label output as "things to check", not legal advice, in the UI and in the audio.
- Never output "this is safe" or "this is legal". Say "no flags found in what I could read" instead.
- Jurisdiction matters: tenant law varies wildly. State clearly that explanations are general, or let users pick their region and keep rules minimal.
- Test with at least 3–4 different real-looking leases, including a messy one, so you know where it breaks.

### Privacy

- Don't log raw document text anywhere: not Firestore, not console logs, not analytics.
- Only store the redacted summary, and only if the user opts in.
- Provide a "delete everything" option and don't keep data by default.
- Check the network tab during your demo and confirm nothing sensitive leaves the browser. You can even show this in the video.
- Use fake data for the demo. Never use a real lease.

### Technical

- Gemini Nano in Chrome needs specific flags, hardware and a model download. Write exact setup steps in your README and test on a clean profile.
- Have a fallback path that actually works when Nano is unavailable, since judges may open the app in a browser without it. Make sure that path still protects privacy (e.g. regex redaction still runs locally even if the model doesn't).
- Verify model names, TTS support and image-input support before building around them. If something isn't available through Firebase AI Logic, cut it rather than faking it.
- Set up App Check properly and add rate limiting, since the app will be publicly testable.

### Submission

- The repo must have a visible open-source license and a real, called Firebase AI Logic integration, not just a mention in the README.
- Keep the video under 3 minutes and show it running in Chrome, including the privacy approval step.
- Provide a hosted URL if you can, since judges are more likely to test something they can open instantly.

## What to cut

- Medical bills and government forms. Mention them as future work only.
- Photo/OCR input, unless it works reliably in testing. Pasted or file text is enough.
- Multiple languages. Support 2–3 well rather than 10 poorly.

## Optional extras if there's room

- A side-by-side "original vs. plain-language" view of each clause.
- A short checklist export (PDF or text) users can take to a tenant-rights org.
- A "compare to typical terms" note, e.g. "late fees above X% are unusual in many places", worded carefully and clearly labeled as general.

## Top priority

If you only polish one thing, make the **approve-before-send redaction screen** excellent.
