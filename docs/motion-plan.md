# CSI motion implementation plan

The phase structure and four prototypes are approved. Each prototype needs its own approval before the next one begins. The site remains Material You, with the original logo, preloader, palette, artwork, content and layout. No business, data, permission or API changes.

## Motion contract

Motion communicates a registered input, a changed state or the origin of a surface. At rest the screen stays still. Only an active loading indicator or the existing preloader may loop. No ambient motion, light pass, pause controls, section reveals, gradients or new decoration. The requested static Home illustration replaces the hero event card. Home alone has a brief entrance. Opening a user-requested surface is a state change.

Use cubic-bezier(0.23, 1, 0.32, 1) for every transition, including exits. Use interruptible CSS transitions or cancelable Web Animations. New input supersedes pending movement immediately. Keyboard-triggered changes and reduced-motion interactions are instant. Keep keyboard focus visible at all times. Do not use blanket transition properties.

| Element | Trigger | Duration | Purpose |
|---|---|---|---|
| Button or navigation surface | Pointer down, release or cancel | 120 ms each | Scale to 0.97 and back without moving layout. No ink or ripple. |
| Hover | Pointer enters or leaves | 150 ms | Color or background only. No lift, icon travel, size or shadow change. |
| Switch, checkbox or tab | Pointer changes the selection | 150–200 ms | Show the new value directly without bounce or overshoot. |
| Menu or popover | Open and close | 180 ms each | Fade and scale from its trigger. |
| Dialog or drawer | Open and close | 250 ms in, 180 ms out | Show the surface origin and restore focus on dismissal. |
| FAQ | Toggle by pointer | 180 ms each | Show which question owns the answer. Keep the native disclosure semantics. |
| Field or request state | Focus, submit, pending, failure or confirmation | 150–200 ms | Preserve caret, field value and control width. Show only actual outcomes. |

No underlines on buttons, navigation, tabs or cards. Preserve identifiable inline prose links. Highlights, tap states and focus rings follow the target radius. No square overlays. Existing artwork may respond briefly to a meaningful action. Admin and finance use state feedback only. The blue stroke is an experiment confined to the Home hero until separately approved.

## Phase 0 · Restored baseline

- The tracked site was restored to 90acf7b by rollback 9b9aaca. Check the production route manifest against the 36 page templates and the 404 and error views.
- Use isolated loopback servers and synthetic fixtures. Audit computed underlines, hover, focused and pressed states on the restored site. Capture examples with route, target and viewport. Fix each in its own prototype or rollout page.
- Capture Home at 1440 × 940 and 390 × 844 before edits. Measure frame intervals and layout shifts separately from video. Check idle motion, keyboard navigation and reduced motion.
- Recheck Dashboard → logo → Home → Dashboard on the baseline. Keep any intermittent navigation failure separate from visual acceptance. Do not modify the logo or preloader to cover it up.
- Keep conditional states, permission variants and missing fixtures visible in the inventory. An unobserved result remains unverified.

## Phase 1 · Four separate reviews

| Order | Page | Prototype scope | Gate |
|---|---|---|---|
| 1 | Home | Single short hero cue, button feedback, desktop and mobile navigation, FAQ open and close. Include a Home-only blue stroke for review. | Motion approved. See the [updated artwork](../test-results/login-review/index.html#art). |
| 2 | Login | Field focus, password visibility, submitting, error, retry and confirmed success. Keep the form still and remove any page entrance. | Stop for Login approval. |
| 3 | Dashboard | Loading to content, navigation selection, mobile drawer and button feedback. Keep content still when ready. | Stop for Dashboard approval. |
| 4 | Finance | Section changes, dropdowns, confirmation, saving and added or changed rows. Keep unchanged numbers stationary. | Stop for Finance approval. |

Home uses one browser-tab visit, including reloads and return navigation. The existing preloader finishes independently. The hero should already be readable and clickable when the brief cue begins. Finish all hero motion in less than 600 ms. No intro replay on scroll, resize, data refresh, theme change or Back. Skip for reduced motion, keyboard navigation, hidden pages or unavailable session storage. No stroke on fields, navigation or success indicators.

Each review includes a list of elements, triggers, durations and purposes, paired before and after browser recordings at both widths, visual findings, test results and explicit gaps. Record genuine input and rendered changes. A still image documents a visual defect only. Separate the four reviews and never advance automatically.

## Phase 2 · Shared components after all four approvals

Extract the approved controls and timings into the shared UI, one consuming page at a time. Maintain native focus, semantics, validation, input method and scroll position. Cancel work on unmount. Avoid global DOM mutation, cloned content, per-frame layout reads and new dependencies. Recheck interrupted input, delayed requests and every state in both themes. Commit each tested page separately.


## Phases 3–7 · Route rollout

Begin only after all four approvals. Work on one page at a time, test every control and commit each page separately. Apply approved components to one-off controls, then record and review that phase before starting the next. Preserve all API routes, permissions, business rules, legal wording and document contents.

| Phase | Routes and fallback views | Motion tailored to the task |
|---|---|---|
| 3 · Public discovery | `/`, `/about`, `/team`, `/events`, `/events/[slug]`, `/privacy`, `/terms` | Approved hero cue, committee controls, event filter movement, calendar changes, FAQ expansion and registration feedback. Keep policy text still. |
| 4 · Identity and recovery | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/account` | Brief responses in existing artwork only where explanatory. Cover password visibility, strength, MFA, backup email, sessions, expired links and resend paths. |
| 5 · Member tools | `/dashboard`, `/id-card`, `/passport`, `/documents`, `/scanner`, `/workspaces`, `/workspaces/[code]` | Role-specific panels, task reordering, document versions, uploads, scanner permission feedback and membership renewal. Keep the QR, camera viewfinder, certificate and PDF contents unobstructed. |
| 6 · Administration | `/admin/attendance`, `/admin/certificates`, `/admin/drives`, `/admin/event-planning`, `/admin/finance`, `/admin/handover`, `/admin/members`, `/admin/payments`, `/admin/people`, `/admin/settings`, `/admin/terms`, `/admin/venues` | Review queues, scoped filters, row edits, permission previews, scheduling, approval and rejection. Keep identifiers, monetary values and confirmation choices stationary. Confirm outcomes from fixture responses. |
| 7 · Verification and recovery states | `/verify`, `/verify/[code]`, `/verify/passport/[code]`, `/health`, 404 and error boundary | Upload, type or replace a file, resolve a code, display verified, invalid, revoked and unavailable results. Exercise outage, retry, recovery and return navigation. Never animate a pending result as valid. |

Total scope is 36 page templates and two fallback views. Metadata and non-visual route handlers have no animation work.

## Phase 8 · Acceptance and handoff

1. Build deterministic local fixtures for each role and outcome. Include empty, loading, slow, success, invalid, unavailable and permission-denied states. Keep real email, payments, accounts, camera data and external services out of the tests.
2. Record real browser interaction at 390 × 844 and 1440 × 940. Check tablet navigation at 820px, both themes, keyboard-only use, touch, zoom and reduced motion. Record the actual UI at normal speed. Edited stills, generated cursor movements and generic frame changes cannot prove an interaction.
3. For every inventory row, store the action, expected visible change, observed result, recording link and timestamp. Test a link through its destination, a dialog through closing and focus restoration, and a form through the resulting UI. Review each clip before assigning **Done**. Otherwise use **Not done** or **Blocked** with the specific reason.
4. Run lint, web and browser type checks, unit tests, production build and browser regression tests. Repeat the logo round trip and quick navigation cycles. Log failures and console errors even when a subsequent run passes.
5. Profile separately from recording. Compare frame times, dropped frames, long tasks and layout shift against Phase 0. Check hidden tabs, offscreen loops, repeated navigation and unmount cleanup. Keyboard and reduced-motion interactions are instant with visible focus.
6. Publish no changes during this review. Keep each page in a separate local commit on `feature/material-you-expressive`. Report remaining gaps and provide one short review reel plus the full route evidence table. No merge or deployment.

## Skill sources

The supplied Skills-main.zip informs the pacing, performance and recording checks. The approved contract above supersedes any conflicting skill defaults, including scroll entrances, staged text reveals and simulated demo videos.

## Phase 0 results

The restored production manifest matched all 36 page templates. The desktop audit also opened 404 and the error boundary with synthetic fixtures. [Local evidence and recordings](../test-results/home-review/index.html) stay outside Git.

- Captured 80 candidates across 38 views, including 61 underlined and 45 square-focus targets. Some targets had both. Inline prose links need contextual review. Repeated shared chrome was sampled on Home. This scan covers rendered controls, not hidden permission states.
- Home produced 23 candidates. Seven action links had underlines at rest or hover. Eighteen controls had square focus outlines, including five FAQ summaries and eleven footer links. Two links had both issues.
- Home first-load and FAQ sample in Chromium without recording overhead. At 390px the 95th percentile frame interval was 16.8ms with no intervals over 25ms and no layout shift. At 1440px it was 16.7ms with two intervals over 25ms and 0.0044 cumulative layout shift. Both settled to zero running animations. These are short local samples.
- The restored Dashboard logo test timed out on /dashboard after five seconds. This predates Home edits. Leave it open for investigation. The recordings skip the existing preloader via its session flag to isolate the prototype.
- Remaining fixture gaps include physical camera scans, approved writes, real email and payment outcomes, permission variants and conditional dialogs. Use synthetic responses for future reviews.

## Phase 1 · Home review

**Home motion approved.** The original recordings show the previous event card. [Compare Home recordings and browse the baseline screenshots](../test-results/home-review/index.html). Choose Replay both and Toggle half speed to compare the first half-second. These are independent recordings of real browser interactions, so exact input times vary.

| Element | Trigger | Duration | Purpose |
|---|---|---|---|
| Hero heading | First visible Home visit after the intro finishes or is skipped | 320 ms | Move 6px into place from 84% opacity. Content remains readable. |
| Code window edge | Starts with the heading | 480 ms total | Draw and fade a short blue stroke along the existing top-left corner, following the new illustration. The first event and its actions now appear in the calendar. |
| Home actions, navigation, theme controls and FAQ summary | Pointer enters or leaves | 150 ms | Change only color or background while keeping geometry stable. |
| Same pressable controls | Pointer down and release | 120 ms each way | Compress to 0.97 and return, preserving the original corner radius. |
| Compact More menu | Pointer opens or dismisses | 180 ms each way | Fade and scale between 0.96 and 1 from the trigger side. |
| FAQ answer and arrow | Pointer expands or collapses | 180 ms each way | Open the associated answer and rotate the arrow together. |

No motion runs at rest. Keyboard interaction, reduced motion and focus outlines are instant. The blue stroke never appears on navigation or other pages. No changes to the preloader or logo.

The desktop repeat scan found zero candidates on Home under the same checks. The captures include the FAQ keyboard ring, Sign in, event actions, section navigation and footer examples. A separate test ran through the normal preloader, then checked that reload does not replay the cue. Dark-mode tablet checks covered interruption, return navigation and menu focus.

| Chromium sample | Restored | Home prototype |
|---|---|---|
| 390px | 16.8ms p95, 0 intervals over 25ms, 0 layout shift | 16.7ms p95, 2 intervals over 25ms, 0.0124 layout shift |
| 1440px | 16.7ms p95, 2 intervals over 25ms, 0.0044 layout shift | 16.7ms p95, 2 intervals over 25ms, 0.0044 layout shift |

The samples include initial loading and FAQ interaction. Sample lengths differed. The mobile shift increased in this run and the cause is unconfirmed. These are browser frame intervals, not a physical-device frame-rate guarantee. One mobile Team tap timed out and succeeded on a fresh run. The comparison includes the successful run. Cross-browser behavior, physical touch devices, rare navigation timing failures and alternate event data remain unverified. Native FAQ expansion can fall back to immediate resizing where intrinsic size interpolation is unsupported.

Production build, lint, color validation, both type checks, 92 web unit tests and all five Home browser tests passed. The full browser suite passed 68 of 69 tests. The Dashboard logo timeout matched Phase 0. The signed-out synthetic profile returned the expected 401 during the mobile recheck. No uncaught page errors were recorded in the four saved walkthroughs.

## Phase 1 · Login review

**Waiting for approval.** [Compare desktop and mobile recordings](../test-results/login-review/index.html). The gallery also compares the Home graphic with the prior event card. Recordings use the synthetic Chromium fixtures at 1440 × 940 and 390 × 844. Sign-in responses were held for 650 ms in the recordings only to make the pending state visible. The existing intro was skipped via its session flag.

| Element | Trigger | Duration | Purpose |
|---|---|---|---|
| Buttons and links | Pointer enters or leaves | 150 ms | Change background or text color while keeping the shape stable. |
| Buttons and account navigation | Pointer down and release | 120 ms each | Scale to 0.97 and return without lifting. |
| Input outline and label | Pointer focus or blur | 150 ms | Identify the current field without moving its contents. |
| Password eye | Show or hide | 150 ms | Fade in the replacement icon. The input changes immediately. |
| Submit button | Pending request | Immediate label, one rotation per second while pending | Keep the action disabled and explain the wait. |
| Error notice | Failed response | 150 ms | Fade in the alert with no shake. Clear on retry. |
| Signed-in check and label | Successful response | Up to 150 ms | Confirm success only while the destination loads. Routing never waits for the animation. |

All transitions use the shared easing curve. Keyboard and reduced-motion feedback is instant. There is no Login entrance, idle movement or blue stroke. The recordings toggle visibility with an empty password field to keep the fixture password private.

Not verified on physical phones, Safari or Firefox, or against real accounts. A fast redirect can cut the success indicator short. Dashboard and Finance remain pending.

Production build, lint, both type checks, color validation and web unit tests passed. The full Chromium rerun passed 71 of 72 tests. At 820px in dark mode the Team click stayed on Home for five seconds. That check passed on the first run and in the isolated rerun of all eight Home and Login tests. The intermittent timeout remains unresolved. Both pairs of videos played in the local gallery.
