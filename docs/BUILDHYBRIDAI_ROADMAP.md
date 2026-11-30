# PrivLens #BuildHybridAI 2026 status

The [hackathon brief](https://firebasehybridaihackathon.devpost.com/) asks for on-device inference when supported, cloud fallback through Firebase AI Logic, and Firebase App Check. Submission requirements include a public source repository with an open-source license, a project description, and a public demo video no longer than three minutes.

## Implemented in PrivLens

- **On-device-first hybrid analysis:** Stage 1 keeps the lease in the browser. After approval, Firebase AI Logic uses `PREFER_ON_DEVICE`; a supported Gemini Nano runs locally first, with Firebase AI Logic cloud fallback protected by App Check.
- **Honest source and privacy states:** The interface distinguishes Gemini Nano, Firebase AI Logic cloud, and deterministic local results. It shows the exact approved payload and live leak audit. Cloud analysis is withheld when App Check is not configured or the privacy audit fails.
- **Safe recovery:** Approved anonymized facts remain in the current browser session after failures. Online retries reuse those reviewed facts without uploading the lease again. Offline/local fallback results are clearly labeled.
- **Evidence and uncertainty:** Findings show whether their quote exactly matches an extracted clause. The renter can export a JSON evidence pack with redacted excerpts, questions, source details, and dates; raw lease text is omitted.
- **Broader privacy patterns:** Redaction now covers international IBANs, international phone numbers, UK postcodes, labeled postal codes, and uppercase name labels, alongside existing U.S. and Canadian formats.
- **Provider consistency:** The Insights negotiation brief uses Firebase AI Logic with App Check and a server-side-computed itemized savings total capped to known annual costs. No server-side Gemini API key is required.
- **Operations:** `/admin/diagnostics` is restricted by the server-side `PRIVLENS_ADMIN_EMAILS` allowlist. The Neon table records daily counts by event/source/error category only; it stores no user IDs, prompts, or lease data and is pruned after 90 days.
- **Existing renter tools retained:** Lease-grounded quotes, English/Spanish/French explanations, read-aloud, landlord questions, the account vault, cost and renewal visuals, and checklist exports remain available in the existing PrivLens visual system.

## Still needed for the Devpost submission

1. **Record the Nano demonstration.** Use supported desktop Chrome with Gemini Nano 4 available. Show actual on-device inference, the user approval step, and Firebase AI Logic cloud fallback/App Check. The current in-app browser cannot verify that hardware/browser path.
2. **Prepare a public repository.** Apache-2.0 is included, but the GitHub repository remains private. Review the full history and configuration for secrets before changing its visibility.
3. **Publish the demo and description.** Upload a public YouTube video under three minutes and complete the Devpost project description.

Native Android and iOS targets are not part of this web implementation; the brief accepts a strong single-platform submission. Add native clients only if there is time to build and validate their separate AI Logic flows.
