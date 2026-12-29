# CSI motion redesign · proposal for review

**Status — awaiting review.** No new animation has been implemented. Rollback `9b9aaca` restores the tracked tree of `90acf7b`, before drafts `f7d4d5d` and `705ee92`. The old recordings describe those drafts only.

## The decision to make first

I recommend one recognizable gesture across CSI. A short blue stroke travels between two points, then settles into the element that changed. On Home it follows the diagonal grid. In navigation it becomes the selection indicator. In a form it becomes the focus line. In a successful submission it finishes as a check. The gesture has a different purpose in each place.

Keep the existing Material You shapes, flat CSI blues, light and dark surfaces, text, typography, logo and preloader. Keep the rectangular bounds of labels, inputs, numbers, document previews and QR codes steady. The user should be able to click immediately, even during an entrance.

**One change I recommend for approval.** Replace the earlier requirement for a permanent loop on every page with continuous motion on illustrated surfaces and activity cues during real work elsewhere. A member reading an ID card or a Treasurer comparing figures should see a still screen at rest. If continuous motion everywhere remains essential, use a slow decorative accent in the page heading on those screens. Keep it outside the content area, with no implication of live status. Both options use a shared pause preference in appearance controls, available before and after login. No floating overlay.

## Phase 0 · Restore and establish the baseline

**Rollback complete. Baseline measurements pending approval.**

- Preserve the original preloader timing and logo geometry. Start Home choreography after the existing completion signal or immediately when the intro is skipped. Never add another loading gate.
- Compare the restored build with the two rejected drafts using the same synthetic fixtures, viewports and local server. Record input latency, long frames, layout shifts and idle activity separately from screen capture.
- Reproduce the intermittent Dashboard → logo → Home → Dashboard failure on the restored version. Record the click target, URL, router response and rendered heading. Separate a baseline navigation issue from an animation regression before changing navigation. Do not mask failures with retries.
- Refresh the inventory from the Next.js page files and production route manifest. Include nested components, conditional dialogs, error boundaries, auth variants and role-specific controls. Assign each control a stable identity using its route, component, action and state. A shared label alone cannot identify a control.

**Exit evidence** — baseline clips, route inventory, navigation reproduction results and a list of fixture gaps.

## Phase 1 · Four working prototypes

Build these locally behind an isolated review entry point. Use the actual CSI components and synthetic data. Each prototype gets a desktop and touch recording, a reduced-motion recording and a comparison with the restored site. Present four short clips first, with detailed footage available separately.

| Prototype | What the reviewer should see | What would reject it |
|---|---|---|
| Home | A small blue point travels along two diagonals of the existing 60px lattice. The two headline lines rise through their own masks. The point settles beside the upcoming event. The CTA is already usable. | A second intro, clipped headline, moving text during reading or a route blocked by animation. |
| Sign in | The mark in the existing account illustration responds to focus. The field label changes emphasis and a short blue rule opens beneath the active input. Submit holds its width through pending, validation failure and retry. | A floating form, jumping password icon, obscured caret or a check before a successful response. |
| Dashboard | A selected destination moves from its old position to its new position. The active panel changes first, followed by supporting cards. Returning restores the previous scroll position and focus. | The entire shell fades out, the indicator crosses unrelated groups or the same cards replay on each refresh. |
| Finance | Switch tabs, filter rows, open a review dialog, cancel, then simulate a rejected submission. Rows retain their identity. The error appears beside the relevant action and focus returns to the trigger. | Moving amounts while reading, a false success cue, duplicate input or a dialog that traps focus after closing. |

### Home timing study

| Time after the intro | Action |
|---|---|
| 0–320 ms | Reveal one route through the lattice using a clipped blue stroke. The background grid stays fixed. |
| 80–500 ms | Reveal “Learn it. Build it.” from 16px below its resting position. |
| 140–560 ms | Reveal “Ship it. Together.” with the same easing. Preserve the single semantic heading and natural wrapping. |
| 260–680 ms | Bring the next-event illustration into focus. If there is no event, finish at the calendar action instead. |
| After 680 ms | Settle into a quiet 16-second light pass along a short piece of the grid. Pause offscreen, in a hidden tab, when paused by the user or under reduced motion. |

**Review gate** — choose the pacing, whether to keep the grid gesture and the idle-motion policy. Revise these four examples before extending the system. No need to review or annotate 38 separate pages to make this choice.

## Phase 2 · Shared interaction components

Extend the existing tokens in `apps/web/src/styles/tokens.css` and components in `apps/web/src/components/ui`. Keep motion state local to each component. Prefer CSS for direct feedback and the Web Animations API for coordinated or interruptible movement. Use one scoped IntersectionObserver for explicitly opted-in sections. No new library without approval.

| Interaction | Proposed timing and behavior |
|---|---|
| Hover, press and release | Lift an actionable surface 2px over 160ms on precise pointers. Fade a symmetric shadow layer. Press to 0.96 over 100ms, then settle over 180ms. Clip ink to the control. Use pointer coordinates or the center for keyboard activation. |
| Loading, success and failure | Reserve the button label width. Show progress only while pending. On confirmed success draw a check in 200ms. On error restore the action and reveal the actual error in 160ms. Announce once. |
| Fields, selects and file uploads | Animate label emphasis and focus line over 160ms. Keep focus rings visible throughout. Transition the selected file into a filename, replace and remove state. Retain native picker and keyboard behavior. |
| Switches and checkboxes | Stretch the thumb slightly on press and slide to the new value in 220ms with one gentle settle. Draw the tick in 160ms. Preserve disabled, mixed and forced-colors states. |
| Tabs, chips and navigation | Move one indicator within its own group in 220ms. Retarget from its current position when interrupted. Handle resizing, wrapping, back navigation and more than one visible navigation group. |
| Cards and sections | Give clickable cards hover and press feedback. Keep informational cards stable. Reveal sections once over 500ms, rising 16px with 60ms stagger. Cap the sequence to keep later controls available. |
| Menus, dialogs, drawers and toasts | Enter in 200–240ms from the trigger or panel edge. Exit in 130–160ms. Handle Escape, outside click and rapid reopening. Restore focus and remove inert state without copying live form contents. |
| Accordions, lists and tables | Expand from the summary, collapse back to it. Animate keyed inserts, removals and reorder in 180–240ms using batched measurements. Preserve selection, scroll anchor and keyboard focus. Avoid playing every row on initial load. |

Use `cubic-bezier(0.16, 1, 0.3, 1)` for entrances and a shorter ease-in for exits. Prefer transform and opacity. Avoid animated filters, layout measurements on every frame, global click handlers that append DOM nodes, whole-document mutation observers and arbitrary page-wide motion selectors.

**Exit evidence** — isolated keyboard, touch and pointer tests for each component. Include interruption, rapid repeated actions, slow responses, rejected requests and reduced motion toggled mid-action.

## Phases 3–7 · Route rollout

Each row is a bounded implementation phase. Apply approved components to one-off controls, then record and review that phase before starting the next. Preserve all API routes, permissions, business rules, legal wording and document contents.

| Phase | Routes and fallback views | Motion tailored to the task |
|---|---|---|
| 3 · Public discovery | `/`, `/about`, `/team`, `/events`, `/events/[slug]`, `/privacy`, `/terms` | Home sequence, section reveals, role and committee artwork, event filter movement, calendar changes, FAQ expansion and registration feedback. Keep policy text still. |
| 4 · Identity and recovery | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/account` | Distinct arrow, plus, key, lock and check illustration states. Cover password visibility, strength, MFA, backup email, sessions, expired links and resend paths. |
| 5 · Member tools | `/dashboard`, `/id-card`, `/passport`, `/documents`, `/scanner`, `/workspaces`, `/workspaces/[code]` | Role-specific panels, task reordering, document versions, uploads, scanner permission feedback and membership renewal. Keep the QR, camera viewfinder, certificate and PDF contents unobstructed. |
| 6 · Administration | `/admin/attendance`, `/admin/certificates`, `/admin/drives`, `/admin/event-planning`, `/admin/finance`, `/admin/handover`, `/admin/members`, `/admin/payments`, `/admin/people`, `/admin/settings`, `/admin/terms`, `/admin/venues` | Review queues, scoped filters, row edits, permission previews, scheduling, approval and rejection. Keep identifiers, monetary values and confirmation choices stationary. Confirm outcomes from fixture responses. |
| 7 · Verification and recovery states | `/verify`, `/verify/[code]`, `/verify/passport/[code]`, `/health`, 404 and error boundary | Upload, type or replace a file, resolve a code, display verified, invalid, revoked and unavailable results. Exercise outage, retry, recovery and return navigation. Never animate a pending result as valid. |

Total scope is 36 page templates and two fallback views. Metadata and non-visual route handlers have no animation work.

## Phase 8 · Acceptance and handoff

1. Build deterministic local fixtures for each role and outcome. Include empty, loading, slow, success, invalid, unavailable and permission-denied states. Keep real email, payments, accounts, camera data and external services out of the tests.
2. Record real browser interaction at 390 × 844 and 1440 × 940. Check tablet navigation at 820px, both themes, keyboard-only use, touch, zoom and reduced motion. Record the actual UI at normal speed. Edited stills, generated cursor movements and generic frame changes cannot prove an interaction.
3. For every inventory row, store the action, expected visible change, observed result, recording link and timestamp. Test a link through its destination, a dialog through closing and focus restoration, and a form through the resulting UI. Review each clip before assigning **Done**. Otherwise use **Not done** or **Blocked** with the specific reason.
4. Run lint, web and browser type checks, unit tests, production build and browser regression tests. Repeat the logo round trip and quick navigation cycles. Log failures and console errors even when a subsequent run passes.
5. Profile separately from recording. Compare frame times, dropped frames, long tasks and layout shift against Phase 0. Check hidden tabs, offscreen loops, repeated navigation and unmount cleanup. Under reduced motion, remove travel, ripple, zoom and loops, keeping focus, color and fades of at most 160ms.
6. Publish no changes during this review. Keep each approved implementation phase in a separate local commit on `feature/material-you-expressive`. Report remaining gaps and provide one short review reel plus the full route evidence table. No merge or deployment.

## Skill sources

From the supplied `Skills-main.zip`, the plan uses `animation-systems` for hierarchy and timing, `animation-on-scroll` for one-time visibility triggers, `masked-reveal` for the two-line heading, `optimize-web-animations` for profiling and cleanup, and `browser-video-recording` for capture framing and media checks. The evidence requirement takes precedence over screenshot-based demo rendering.
