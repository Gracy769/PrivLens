# PrivLens Homepage: Animated Walkthrough Spec

A build spec for the PrivLens landing page. It replaces the need for a screen-recorded demo video on the homepage by turning the product story into a scripted, scroll-driven animation that runs entirely in the browser.

Paste this whole file into your AI builder, or feed it phase by phase using the prompts in section 14.

---

## 0. Read this first

**What exists today.** A React + TypeScript app (Firebase AI Logic + Gemini Nano) with these routes:

| Route | Purpose |
|---|---|
| `/` | Currently shows the lease workspace. Becomes the new landing page. |
| `/lease-check` | The real 3-step workspace (Paste, Approve Before Send, Things to Check). Keep working exactly as is. |
| `/privacy-firewall` | Explains the redaction layers. |
| `/landlord-letters` | Landlord letter builder. |
| `/move-in-checklist` | Day-1 checklist. |
| `/hybrid-setup` | Firebase and Nano setup. |
| `/login` | Account. |

**The job.** A visitor lands on `/`, and within 10 seconds understands: *paste a scary lease, your personal details get stripped on your device, you approve what leaves, you get plain-language things to check, in your language, out loud.* Then they click through to the real tool.

**The memorable moment (spend the boldness here, keep everything else quiet).** The redaction scene: a scanning line sweeps a lease, and personal details collapse into labeled chips while the rest of the text stays readable. Every other section is calm and restrained so this one lands.

**Hard rules.**

1. Do not break or move the existing `/lease-check` flow, state, Nano detection hook, or Firebase wiring.
2. The homepage animation is a **scripted simulation using synthetic data only**. It must never read the user's clipboard, files, or real lease text, and must make no network or model calls.
3. Label the simulation honestly (see section 4.2). Judges and users must be able to tell the animation from the live tool.
4. No invented statistics, testimonials, user counts, or "as seen in" logos. Qualitative claims only.
5. No claim stronger than what the app actually does (see the copy rules in section 12).
6. Respect `prefers-reduced-motion` (section 10).

---

## 1. Concept

The page is a guided story told by one fake lease document that travels through the product as the visitor scrolls.

```
 HERO ------------> lease document + autoplay mini reel (loops)
   |
 SCENE 1 Paste ---> the lease appears, line by line
 SCENE 2 Redact --> scan line, personal details become chips   <- the one big moment
 SCENE 3 Approve -> a firewall; only approved facts cross it
 SCENE 4 Check ---> flag cards, each tied to its clause
 SCENE 5 Speak ---> language switch + audio waveform
 SCENE 6 Offline -> airplane toggle, tool keeps working
 SCENE 7 Hybrid --> device/cloud diagram draws itself
 TRUST -----------> not legal advice, open source, delete all
 CTA + FOOTER
```

A sticky stage stays pinned while scroll position drives the story forward (scrollytelling). The same document is reused in every scene so the visitor tracks one object, not seven separate widgets.

Also provide **Cinema Mode**: a button that auto-plays the whole story start to finish with no scrolling needed. This doubles as a clean source for a screen recording for the hackathon video (section 9).

---

## 2. Design system (reuse what exists)

**Instruction to the builder:** inspect the current CSS or Tailwind config and reuse the existing tokens. Only define the values below if a token is missing. Do not introduce a second palette.

### 2.1 Colors (approximate values read from the current UI)

| Token | Role | Approx. value |
|---|---|---|
| `--pl-pink` | Primary actions, active tab, brand accent | `#FF1A7E` |
| `--pl-pink-glow` | Button shadow and neon glow | `rgba(255, 26, 126, 0.35)` |
| `--pl-teal` | "Stays on your device" and success | `#00A88A` |
| `--pl-ink` | Headings, body text | `#2B2B2B` |
| `--pl-muted` | Secondary text | `#6B6B6B` |
| `--pl-bg` | Page background | `#F6F5F4` |
| `--pl-card` | Cards | `#FFFFFF` |
| `--pl-night` | Dark stage for the firewall and redaction scenes | `#14121A` |
| `--pl-amber` | "Things to check" flags | `#F5A524` |
| `--pl-block` | Blocked or redacted state | `#E5484D` |

**Usage logic.** Pink means "do something". Teal means "this is happening on your device". Amber means "look at this clause". Red means "blocked from leaving". Never use a color for decoration if it already carries meaning.

### 2.2 Type

- **Headings:** the serif already used in the app (large, dark, slightly tight). Keep it.
- **Body and UI:** the existing clean sans.
- **Logo:** keep the script wordmark as is.
- **Scale:** hero headline `clamp(2.5rem, 6vw, 4.75rem)`, scene headline `clamp(1.75rem, 3.5vw, 3rem)`, body `1.0625rem` at line-height 1.6, max line length about 65 characters.
- Mobile body text never below 16px. For readability by older and non-native readers, prefer generous line-height over small caps or tracked-out labels.

### 2.3 Shape and depth

- Cards: large radius (about 20 to 24px), soft shadow. Use **different radii by role**: pills for chips, 12px for inputs and small cards, 24px for the main document stage. Do not apply one radius to everything.
- The dark stage scenes use a faint pink and teal glow behind the document, not gradient washes across the page.

### 2.4 Things to avoid

- Fade-and-slide-up on every section and hover lift on every card. Motion here is **earned**: it only appears when it shows something changing.
- A tracked-out ALL-CAPS label above every heading.
- Meta strings joined with middle dots.
- Numbered markers, **except** in the 4-step process where the content really is a sequence.
- Highlighting a single word of a headline in color.

---

## 3. Tech and architecture

**Stack:** React + TypeScript (existing). Add only:

- `motion` (the Framer Motion package) for scroll-linked and layout animation
- No GSAP, no Lottie, no video files, no WebGL. Everything is SVG, CSS, and DOM.

**Performance budget:**

- Animate only `transform` and `opacity` (and SVG `stroke-dashoffset`). Never animate `width`, `height`, `top`, `left`, or `box-shadow` in a loop.
- Lighthouse performance 85 or higher on mobile emulation, CLS under 0.05, no layout shift when scenes mount.
- Initial JS for the landing route lazy-loaded; scenes below the fold mount only when near the viewport.
- Total added JS under about 60 KB gzipped beyond the existing bundle.

**Suggested file layout:**

```
src/landing/
  LandingPage.tsx          // route "/" composes the scenes
  data/demoLease.ts        // synthetic lease text + PII spans + flags (section 5)
  hooks/
    useReelTimeline.ts     // hero loop state machine
    useSceneProgress.ts    // wraps useScroll for one sticky scene
    useReducedMotion.ts
    useCinemaMode.ts       // auto-play controller
  components/
    DemoStage.tsx          // the shared document card
    LeaseDocument.tsx      // renders text with highlightable spans
    PiiChip.tsx
    FirewallScene.tsx
    FlagCard.tsx
    WaveformBars.tsx
    OfflineToggle.tsx
    HybridDiagram.tsx
    ScrollProgress.tsx
    SimulationBadge.tsx
  scenes/
    Hero.tsx
    ScenePaste.tsx
    SceneRedact.tsx
    SceneApprove.tsx
    SceneCheck.tsx
    SceneSpeak.tsx
    SceneOffline.tsx
    SceneHybrid.tsx
    Trust.tsx
    FinalCta.tsx
```

**Scene pattern (every pinned scene uses this):**

```tsx
// Outer wrapper is tall; inner stage is sticky.
<section ref={ref} style={{ height: "300vh" }}>
  <div className="sticky top-[72px] h-[calc(100vh-72px)] ...">
    {/* progress (0..1) drives all child transforms via useTransform */}
  </div>
</section>
```

Scroll progress per scene is mapped to named beats (for example 0.0 to 0.25 is "text visible", 0.25 to 0.6 is "scan"). Express beats as constants at the top of each scene file so they are easy to tune.

**Sticky offset:** the existing nav is about 72px tall; account for it in `top` and in scroll margins.

---

## 4. Hero

### 4.1 Layout

Desktop: two columns, text left, demo reel right. Mobile: text first, reel below, reel height capped at about 60vh.

```
+----------------------------------------------------------+
| nav (existing)                                           |
+----------------------------------------------------------+
|  Understand your lease          +----------------------+ |
|  without handing over           |  lease doc + reel    | |
|  your data.                     |  (autoplay, loops)   | |
|                                 |                      | |
|  Paste a lease. Personal        +----------------------+ |
|  details are removed on your    |  "Simulated walk-    | |
|  device. You approve what       |   through, sample    | |
|  leaves. Get plain-language     |   data"              | |
|  things to check, in your       +----------------------+ |
|  language.                                               |
|  [Check my lease]  [Watch it work v]                     |
+----------------------------------------------------------+
```

**Copy (use exactly):**

- Headline: `Understand your lease without handing over your data.`
- Subhead: `Paste a lease. Your name, address, and account numbers are removed on your device. You approve what leaves. You get a plain-language list of things to check, in your language.`
- Primary button: `Check my lease` (goes to `/lease-check`)
- Secondary button: `Watch it work` (smooth-scrolls to Scene 1, or starts Cinema Mode on a long press or second click; see section 9)
- Small line under buttons: `General information only. Not legal advice.`

### 4.2 The simulation badge (required)

A small pill pinned to the corner of the reel: `Simulated walkthrough with sample data`. Next to it, a link: `Try it with your own lease` pointing to `/lease-check`. This is what keeps the homepage honest.

### 4.3 The hero reel (autoplay loop, about 14 seconds)

A single state machine drives a compact version of the whole story. Implement `useReelTimeline` as an ordered array of steps with durations, advancing with `setTimeout` (or `motion` sequences), pausing when the tab is hidden (`document.visibilityState`) and when the reel is offscreen (IntersectionObserver).

| Step | Duration | What the viewer sees |
|---|---|---|
| 1 `paste` | 2.0 s | Lease text types in (characters appear in fast bursts, not letter by letter forever). Caret blinks. |
| 2 `scan` | 2.5 s | A pink vertical scan line sweeps top to bottom. As it passes each personal detail, that text snaps into a chip (`[NAME_1]`, `[ADDRESS_1]`, `[SSN_1]`, `[PHONE_1]`, `[EMAIL_1]`). A small counter in the corner ticks up: `5 removed on this device`. |
| 3 `approve` | 2.5 s | Chips lift into a side panel titled `What leaves your device`. Only 4 non-personal facts appear (rent, term, deposit, notice period). The SSN chip shakes once and is marked `Blocked`. |
| 4 `flags` | 3.0 s | Three amber cards slide in: the late fee, the auto-renewal, the early-termination fee. Hovering or auto-highlighting links each card to its clause in the document. |
| 5 `speak` | 2.5 s | Language pill cycles English, Español, Français. A waveform animates. Card text crossfades to the chosen language. |
| 6 `reset` | 1.5 s | Everything softly resets and the loop restarts. |

Rules:

- The loop must pause on hover or focus and show a visible `Pause` and `Replay` button (accessible, keyboard operable).
- Reduced motion: show the final composed frame (step 4) as a static image-like layout with no autoplay.

---

## 5. Synthetic data (`demoLease.ts`)

All demo content is fake. Use obviously fictional details and never anything resembling a real person.

```ts
export const DEMO_LEASE = `RESIDENTIAL LEASE AGREEMENT

This Agreement is made between Jordan A. Rivera ("Tenant") and Maple Court Holdings LLC ("Landlord") for the premises at 412 Maple Court, Apt 3B, Springfield.

Section 1. Term
The term of this Agreement is 12 months, beginning April 1, 2026 and ending March 31, 2027. After the initial term, tenancy converts to month-to-month unless either party provides 30 days written notice.

Section 2. Monthly Rent & Grace Period
Tenant agrees to pay monthly rent of $1,850 due on the 1st day of each month. A grace period of 5 days applies. If rent is received after the 5th day, a late fee of $50 (approx. 2.7%) may be assessed.

Section 3. Security Deposit
Tenant shall pay a security deposit of $1,850. The deposit will be returned within 60 days after move-out, less any deductions.

Section 4. Early Termination
If Tenant ends this Agreement before the end of the term, Tenant shall pay a fee equal to two months' rent.

Section 5. Entry
Landlord may enter the premises with 24 hours notice for inspection or repairs.

Contact: Jordan A. Rivera, 555-0142, jordan.rivera@example.com. SSN on file: 123-45-6789. Account for rent: 0001234567.`;

export const PII_SPANS = [
  { token: "[NAME_1]",    text: "Jordan A. Rivera" },
  { token: "[ADDRESS_1]", text: "412 Maple Court, Apt 3B, Springfield" },
  { token: "[PHONE_1]",   text: "555-0142" },
  { token: "[EMAIL_1]",   text: "jordan.rivera@example.com" },
  { token: "[SSN_1]",     text: "123-45-6789" },
  { token: "[ACCOUNT_1]", text: "0001234567" },
];

export const SAFE_FACTS = [
  { label: "Monthly rent",        value: "$1,850" },
  { label: "Lease term",          value: "12 months" },
  { label: "Security deposit",    value: "$1,850" },
  { label: "Notice to end",       value: "30 days written" },
  { label: "Late fee",            value: "$50 after day 5" },
  { label: "Early termination",   value: "2 months' rent" },
];

export const FLAGS = [
  {
    id: "late-fee",
    title: "Late fee after a 5-day grace period",
    clauseId: "section-2",
    why: "A $50 fee applies if rent arrives after the 5th. Worth knowing the exact cutoff and how payment is counted.",
    ask: "Does rent count as received when I send it or when you receive it?",
  },
  {
    id: "month-to-month",
    title: "Lease converts to month-to-month after 12 months",
    clauseId: "section-1",
    why: "After the first year, either side can end it with 30 days written notice, which also means terms may change.",
    ask: "Will the rent or other terms change when the lease becomes month-to-month?",
  },
  {
    id: "early-termination",
    title: "Early exit costs two months' rent",
    clauseId: "section-4",
    why: "Leaving before March 31, 2027 triggers a fee equal to two months of rent.",
    ask: "Is there a way to reduce this fee if I find a replacement tenant?",
  },
  {
    id: "deposit-return",
    title: "Deposit returned within 60 days",
    clauseId: "section-3",
    why: "The deposit comes back up to 60 days after move-out, minus deductions.",
    ask: "Will you give me an itemized list of any deductions?",
  },
];
```

**Wording rules for flags.** Flags are neutral "things to check". Never write "illegal", "unfair", "unenforceable", or "safe". Every flag shows the clause it came from and a ready-to-ask question. If the scene ever shows a "no flags" state, the text is `No flags found in the part I could read`.

Use the existing in-app sample names if they already exist (`Standard Apt`, `Hidden Fees Trap`, `Messy Scan`, `Roommate Lease`). The landing page may reuse the same text so the demo matches the live app.

---

## 6. Scenes in detail

All scene text uses sentence case. Each scene has one headline, one short paragraph (2 sentences max), and the pinned visual.

### Scene 1: Paste

- **Headline:** `Start with the lease you were handed.`
- **Body:** `Paste the text or upload a .txt copy. At this point nothing has been sent anywhere.`
- **Visual:** the `LeaseDocument` card fills line by line as scroll progresses (opacity and a small clip-path reveal per paragraph, not a slide). A faint `Stays on your device` teal pill sits above the card.
- **Interaction:** none. Visitors read it as they scroll.

### Scene 2: Redact on your device (the big moment)

- **Headline:** `Personal details come out first.`
- **Body:** `Two checks run in your browser: Gemini Nano reads the document, then a fixed pattern check catches anything it missed, such as numbers and emails.`
- **Visual (dark stage):**
  - Background switches to `--pl-night` with a soft pink and teal glow behind the document.
  - A thin vertical scan line (pink, with a glow trail) moves down the text as scroll progresses.
  - When the line passes each `PII_SPANS` entry, the plain text transforms in place into a chip showing the token. Use a layout animation so surrounding text reflows smoothly, not a hard jump.
  - A two-lane "layers" indicator at the side: `Layer 1: Gemini Nano` lights up for the name and address, `Layer 2: Pattern check` lights up for the phone, email, SSN, and account number. This shows the two-layer design honestly.
  - Counter in the corner: `6 details removed` with a number that ticks up.
- **Detail:** the redacted tokens use the same color as the final payload chips, so the viewer connects them later in Scene 3.
- **Implementation hint:** render the document as an array of segments `{type: "text"|"pii", value, token}`. The progress value decides how many PII segments are in the "chip" state. Chips animate `scale` 0.9 to 1 and a brief glow, nothing larger.

### Scene 3: Approve before anything is sent

- **Headline:** `You decide what leaves your device.`
- **Body:** `You see the exact list before anything goes to the cloud. Untick anything you would rather keep back.`
- **Visual (dark stage continues):**
  - Left: the document with chips. Right: a panel titled `What leaves your device` listing `SAFE_FACTS` as rows with checkboxes.
  - Between them, a vertical "firewall" line drawn with SVG (pink dashed, subtle pulse).
  - Small "packets" (6px dots or short pills) flow left to right carrying fact labels. Approved facts pass through the line and land in the panel. When a packet carrying a personal chip reaches the line, it stops, flashes `--pl-block`, and fades with the label `Stays here`.
- **Interaction (real, not scroll-driven):** the visitor can click the checkboxes in this scene. Unchecking a fact fades that row to 40 percent opacity and the packet for it stops at the line. This gives a genuine "I'm in control" moment on the landing page.
- **Footer note in the scene:** `Raw text is never sent. Only the approved facts above.` (see copy rules in section 12 before keeping this exact line)

### Scene 4: Things to check

- **Headline:** `Plain-language flags, tied to the exact clause.`
- **Body:** `Each card points to where it came from in your lease and gives you a question you can ask.`
- **Visual (back to light stage):** a two-column layout. Left: the document with clauses. Right: a stack of amber `FlagCard`s from `FLAGS`.
- **Interaction:** hovering (or keyboard-focusing) a card highlights its clause in the document with a soft amber underline band, and scrolls the document slightly to it. Provide a `Copy question` button on each card that copies the `ask` text and shows a short `Copied` confirmation.
- **Scroll motion:** cards enter one at a time as scroll progresses. This is the only place cards stagger in.

### Scene 5: In your language, out loud

- **Headline:** `Hear it in the language you think in.`
- **Body:** `Choose a language once. Read it, or have each clause read aloud at a calm pace.`
- **Visual:** language pills (English, Español, Français, plus whichever the app actually supports). Selecting a pill crossfades the sample flag text. A waveform (`WaveformBars`, 24 bars, CSS-animated scaleY) plays when a `Read this aloud` button is pressed.
- **Truthfulness:** the waveform is a visual only. Do not play any audio file on the landing page. If the app uses real TTS, link to `/lease-check` for the real thing. The sample translations are short, hand-written strings in the data file.

### Scene 6: It still works offline

- **Headline:** `No signal? The private part still runs.`
- **Body:** `Redaction and the quick checklist work on your device. Cloud explanations wait until you are back online.`
- **Visual:** an `OfflineToggle` (airplane icon switch). Toggling it:
  - flips the status chip from `Cloud connected` (teal outline) to `Working on device` (teal filled),
  - greys out the `Deep breakdown` button with the tooltip `Needs a connection`,
  - leaves the flag cards fully visible and usable.
- **Interaction:** the toggle is real and keyboard accessible. The scene does not require the visitor to use it, but nudge with a one-time pulse after the scene is 60 percent in view.
- **Truthfulness:** only show behavior that the real app has. Mirror the existing `Test Offline Mode` button label and logic names.

### Scene 7: Hybrid, in one picture

- **Headline:** `On your device where it matters. In the cloud where it helps.`
- **Body:** `Private steps stay local. Only the approved facts go to the cloud model for the deeper explanation.`
- **Visual:** an SVG diagram that **draws itself** with scroll (animate `pathLength` 0 to 1):

```
  [ Your browser ]                           [ Cloud ]
   Gemini Nano  --- approved facts only --->  Gemini model
   Pattern check                              (via Firebase AI Logic)
   Redaction                                         |
        ^                                            v
        +----------- explanation + audio <------- Reply
   Local storage (optional, opt-in)         App Check protects the API
```

- Nodes light up in the order the data actually moves. Device-side nodes are teal, cloud-side nodes are pink, the boundary is a dashed line.
- Keep labels exactly aligned with real components (Gemini Nano, Firebase AI Logic, App Check, Firestore only if actually used).

### Trust section

Quiet, no animation beyond a normal entrance. Three small cards with **different** emphasis, not a symmetrical grid of identical cards:

1. `Not legal advice.` A short paragraph: PrivLens helps you understand and prepare questions. For legal decisions, talk to a qualified person or a local tenant organization.
2. `Open source.` Apache 2.0, with a link to the repository.
3. `You can wipe it.` A working `Delete all` button wired to the same function the workspace uses.

### Final CTA

- **Headline:** `Bring the lease you were nervous to sign.`
- **Button:** `Check my lease` (pink, glow). A secondary text link: `See how the privacy firewall works` (goes to `/privacy-firewall`).

Then the existing footer unchanged.

---

## 7. Global interaction pieces

- **ScrollProgress:** a 3px pink bar fixed under the nav showing page progress, plus small dots on the right edge for the 7 scenes (hidden on mobile). Dots are buttons with `aria-label="Go to scene: Redact"` and focus rings.
- **Scene transitions between light and dark stages:** crossfade the background color over about 400 ms, driven by scroll progress so it never flashes.
- **Active nav item:** keep the existing pink active state; do not change nav layout.
- **Smooth scroll:** `scroll-behavior: smooth` only when reduced motion is off. Use `scroll-margin-top: 80px` on scene wrappers.
- **Hover:** subtle, only on actionable elements (buttons, cards that respond, chips with a tooltip). No global hover lift.

---

## 8. Chips: the shared component

`PiiChip` appears in the hero, Scene 2, and Scene 3, so it must be consistent.

- Pill shape, mono-weight label feel is optional but keep the same font as UI text.
- States: `plain` (shows original text), `chip` (shows token, pink-tinted), `blocked` (red-tinted, strikethrough original, `Stays here` tooltip).
- Entrance: `scale` 0.92 to 1 and 120 ms glow, then settle. No bounce.

---

## 9. Cinema Mode and recording

**Cinema Mode** is a controller (`useCinemaMode`) that plays all scenes in order automatically.

- Trigger: the `Watch it work` button. A small control bar appears bottom center: `Pause`, `Restart`, `Exit`, plus a thin progress line.
- Behavior: it scrolls to each scene (smooth, eased) and holds for that scene's duration, advancing the scene's progress itself so the animation plays without the visitor scrolling. Suggested hold per scene: 6 to 9 seconds, total about 60 to 75 seconds.
- `Esc` exits. Any manual scroll or click pauses it.
- Reduced motion: Cinema Mode is replaced by a simple "next scene" stepper.

**Recording mode:** `/?demo=1`

- Hides the scroll progress dots, the cookie or banner chrome, and the simulation badge's link (keep the badge text).
- Starts Cinema Mode automatically after a 1 second delay.
- Cursor hidden, no scrollbars, locked to a 16:9 container when the window is large.
- Use this URL in a screen recorder to produce a clean intro clip.

**Important for the hackathon video.** The animated walkthrough is an intro, not proof. The submission video must also show the real app running in Chrome: pasting a lease, the redaction screen, the approve step, cloud versus on-device status, and ideally the network tab showing no raw text leaving the browser.

---

## 10. Accessibility

- `prefers-reduced-motion: reduce`: no autoplay loops, no scan sweeps, no parallax. Show each scene as a static composed layout, with the final frame of its animation. All information stays available.
- All interactive items keyboard reachable in logical order with visible focus rings (2px pink offset).
- The animated hero reel has `role="img"` with a concise `aria-label` that describes the whole sequence, plus the visible Pause and Replay buttons. Decorative SVGs get `aria-hidden="true"`.
- Color is never the only signal: flags have an icon and the word `Check`, blocked chips have a strikethrough and the label `Stays here`, status chips have text.
- Contrast: body text at least 4.5:1, large text at least 3:1, including text over the dark stage. Verify pink-on-white button text and teal-on-light text.
- Screen reader live region announces scene-level changes in Cinema Mode (`Scene 2 of 7: Personal details removed`).
- Do not trap scroll. The sticky scenes must not capture keyboard focus or block Tab navigation.

---

## 11. Responsive behavior

| Breakpoint | Behavior |
|---|---|
| 1024px and up | Two-column hero, side-by-side document and panel in scenes 3 and 4. |
| 640 to 1023px | Single column, document above panel, sticky height reduced to 80vh. |
| Under 640px | Scenes stop being pinned. Each scene becomes a normal stacked block with a short, auto-playing (when in view) animation. The scan, chips, and packets still animate, but driven by IntersectionObserver time instead of scroll position, because tall sticky scenes feel bad on phones. Hide the right-edge dots. |

Touch: all tap targets at least 44px. No hover-only information.

---

## 12. Copy and claims rules (do not skip)

- **Say what is true.** The strongest accurate privacy statement is: *raw lease text stays in your browser; the approved, redacted facts are what can go to the cloud.*
- Avoid `100% private`, `completely secure`, `zero risk`, `nothing ever leaves` as universal claims. If the app has a cloud step, say that plainly.
- Avoid `AI lawyer`, `legal review`, `legally safe`, `guaranteed`, or anything implying legal advice.
- Do not state that the system will always catch everything. Redaction can miss things, which is why users review and can edit before sending. Say so once, near the approve scene: `You can add or remove redactions before sending.`
- Do not invent numbers like `used by thousands` or `saves $X`. The only numbers on the page come from the synthetic lease.
- Use plain verbs and sentence case. Buttons say what happens: `Check my lease`, `Copy question`, `Delete all`.

---

## 13. Acceptance checklist

**Functional**

- [ ] `/` shows the new landing page; `/lease-check` still runs the real 3-step flow unchanged.
- [ ] `Check my lease` and nav links route correctly.
- [ ] Hero reel loops, pauses on hover and when offscreen, and has working Pause and Replay.
- [ ] Scene 2 chips and the counter match `PII_SPANS` exactly.
- [ ] Scene 3 checkboxes really change which packets pass.
- [ ] Scene 4 card hover or focus highlights the correct clause.
- [ ] Offline toggle changes the status chip and disabled states.
- [ ] Cinema Mode plays all scenes, `Esc` exits, `/?demo=1` autoplays.
- [ ] No network requests are made by any landing scene (check the Network tab).
- [ ] No real user data is read or stored by the landing page.

**Quality**

- [ ] 60 fps scroll on a mid-range laptop; only transform and opacity animated.
- [ ] No layout shift (CLS under 0.05).
- [ ] Reduced motion produces a complete, readable static page.
- [ ] Works at 360px width.
- [ ] Keyboard-only walk-through possible, with visible focus everywhere.
- [ ] Contrast checks pass on both light and dark stages.

**Honesty**

- [ ] The simulation badge is visible in the hero and in Cinema Mode.
- [ ] No claim on the page is stronger than the real app's behavior.
- [ ] `Not legal advice` is present on the hero and in the trust section.

---

## 14. Build it in phases (paste one at a time)

**Phase 1: skeleton and routing**

> Move the current workspace from `/` to `/lease-check` if it is not already there, keeping all state and hooks intact. Create a new landing page at `/` with the section structure from the PrivLens Homepage Animation Spec: Hero, 7 scene sections (empty pinned wrappers using the sticky scene pattern), Trust, Final CTA, then the existing footer. Reuse existing design tokens and nav. Do not add animations yet. Add the `src/landing/` folder layout from section 3 and the synthetic data file from section 5.

**Phase 2: hero and reel**

> Build the Hero (section 4) and `useReelTimeline` with the 6-step loop table. Use only synthetic data from `demoLease.ts`. Add the simulation badge, Pause and Replay, visibility and offscreen pausing, and reduced-motion fallback. No network calls.

**Phase 3: scenes 1 to 4**

> Build Scenes 1 to 4 as specified in section 6, using `motion` `useScroll` and `useTransform`. Scene 2 must use the scan-line plus chip-transformation effect with the two-layer indicator and counter. Scene 3 needs the working checkboxes and packet animation. Scene 4 needs the clause highlighting and Copy question buttons.

**Phase 4: scenes 5 to 7 and trust**

> Build Scenes 5 to 7, the Trust section, and the Final CTA. The hybrid diagram must draw with `pathLength` driven by scroll. Wire the Delete all button to the existing function.

**Phase 5: global polish and Cinema Mode**

> Add ScrollProgress, scene dots, light-to-dark stage transitions, Cinema Mode with its control bar, and the `/?demo=1` recording mode. Then run through the acceptance checklist in section 13 and fix everything that fails. Report what you changed.

---

## 15. Optional extras (only if everything above is done)

- A tiny live status chip in the nav or hero that shows the **real** Gemini Nano availability (available, downloading, unavailable), using the app's existing detection hook. Do not fake or guess the state.
- A subtle sound-free "keyboard shortcuts" hint for Cinema Mode (`Space` pause, `Esc` exit).
- A one-line "what changed from the last version" note in the footer for judges (version and date).
- A static Open Graph image (a still of the redaction scene) for link previews, generated from the SVG, not a photo.

---

## 16. One-paragraph summary for the builder

Build a scroll-driven landing page for PrivLens at `/`. A single synthetic lease travels through seven pinned scenes: paste, on-device redaction with a scan line turning personal details into chips (the one dramatic moment), an approve-before-send firewall with working checkboxes, clause-linked "things to check" cards, language and audio, an offline toggle, and a self-drawing hybrid diagram. Use `motion` with transform and opacity only, reuse the existing pink, teal, and serif/sans design tokens, add a looping hero reel and a Cinema Mode (`/?demo=1` for recording), label the walkthrough as a simulation with sample data, honor reduced-motion, and keep every claim as strong as the real app, no stronger.
