# CSI GCET SB — Frontend completion and production readiness

**Planning baseline · 18 December 2026**
Branch `feat/frontend-updates` at `d0f4561` · local main `df899ba` · 5 frontend commits · 50 reachable commits · 27 page routes · 18 API module directories

**Release decision — Hold deployment.** Local verification is complete. Production email delivery, branch review of Terms and Privacy, and real-device checks remain open. See [release evidence](#release-evidence).

Use this file to track each phase. Check an item only after verifying it. Add the commit, test results and any limitations to the [evidence log](#evidence-log). For failed checks, record the route, user role, reproduction steps and expected behavior. Keep credentials, tokens and personal data out of evidence.

| Priority | Meaning |
| --- | --- |
| P0 | Protect the working tree and correct functional defects first |
| P1 | Complete core journeys, visual consistency and accessibility |
| P2 | Improve maintainability, performance and regression prevention |
| P3 | Verify release readiness and document remaining limitations |

## Scope and audit basis

- Follow the working copy of [DESIGN.md](DESIGN.md). Preserve the Next.js App Router, React, TypeScript, Tailwind, NestJS, Prisma, PostgreSQL and shared schemas.
- Keep public URLs, session behavior, permissions and existing workflows stable. Limit API work to verified frontend dependencies. No new public endpoint or database migration is planned.
- The pasted audit describes CSI. The supplied `Report.md` assesses the GCET × Exxat Hackathon Portal. Use its general review criteria for accessibility, contracts, testing and release checks. Its Supabase and candidate-management findings and production verdict do not apply to this checkout.
- Existing validation covers source patterns and six light-theme contrast pairs. It cannot establish accessibility or production readiness for rendered pages.

## Phase 0 — Preserve existing work and establish the baseline · P0

- [x] Review workspace structure, branch history, tracked changes and untracked files.
- [x] Compare both reports with the current project and identify CSI-specific issues.
- [x] Rerun color, contrast, content, web typecheck, web lint and web unit checks.
- [x] Record baseline, planned changes and acceptance criteria in this root checklist.
- [x] Compare each deleted auth page at HEAD with its replacement under `apps/web/src/app/(auth)`. Review request bodies, field validation, session updates, links, query parameters, errors and redirects.
- [x] Verify all five old URLs resolve directly and after refresh. Capture the baseline before refactoring.
- [x] Account for all pre-existing changes when preparing commits. Keep unrelated edits separate and inspect both staged and unstaged diffs.

### History to preserve

| Commit | Relevant work |
| --- | --- |
| `2d71847` | Design system, design reference and accessibility foundations |
| `567f5fe` | Focus indicators, search labels and required markers |
| `981b67d` | Terms page, footer link and responsive navigation |
| `b5322b4` | Visible navbar auth controls and heading cleanup |
| `d0f4561` | Palette, hero behavior, admin status view and copy |

### Working tree before this checklist

| State | Contents |
| --- | --- |
| 9 modified | Design spec, root layout, homepage, navbar, footer, landing thread, global CSS, tokens and Tailwind config |
| 5 deleted | Former login, registration, forgot-password, reset-password and email-verification pages |
| 18 untracked | 5 replacement pages, auth group layout, 5 auth components, SiteChrome and 6 shared UI files |
| Staged | None |

**Exit criterion** — Every moved route has an equivalent entry point and every existing edit has been accounted for before staging.

## Phase 1 — Correct public data and navigation · P0

### Homepage statistics and membership

- [x] In [the homepage](apps/web/src/app/page.tsx), remove fallback counts of 120, 15 and 95, the 14 and 85 substitutions for zero, and artificial plus signs. Label totals according to what the API counts.
- [x] Render genuine zeros. Hide unavailable metrics or show an unavailable message on failed or malformed responses. Never substitute example data.
- [x] [PublicService](apps/api/src/modules/public/public.service.ts) now counts generated certificates with an issuance timestamp and no revocation timestamp. The unit test checks the count filter and zero case. Preserve the response shape.
- [x] Remove the fallback membership dates, hardcoded academic session and default-open flag. Use `membership_drive` for open and closed states and separate unavailable messaging for failed requests.
- [x] Use the same drive messaging across hero, join section and auth panels. Preserve account creation independently of membership enrollment where supported.
- [x] Test open, closed, missing and expired drive windows, API outages and a valid all-zero response.

### Event data

- [x] Replace `limit=1` with `per_page=1` in the homepage and login requests. Use `status=upcoming` and the shared event summary type.
- [x] Read the event list from `data` on login. Removed the array and `events` assumptions. Preserve server-side fetching on home and non-blocking client fetching on login.
- [x] Replace fictional hero and flagship events, dates and venues with real data. Provide distinct no-events and service-unavailable states with a working calendar link.
- [x] Check the registration window before offering registration or a waitlist. Reflect full, closed and past states consistently on cards and detail pages.
- [x] Verify a populated result, empty list, network failure and malformed response without blocking sign-in.

### Authentication-aware actions

- [x] Restore signed-in dashboard navigation in the hero. Keep guest actions visible after session resolution and avoid guest-action flicker while loading.
- [x] Honor the event page's `/login?redirect=/events/<slug>` after a successful login. Validate a same-origin event detail path, reject external or malformed destinations and default to `/`.
- [x] Test direct login, event-originated login, failed login followed by retry and invalid redirect values.

**Exit criterion** — No invented live data appears during builds, outages or empty responses. Signed-in visitors can reach the dashboard and event visitors return to the selected event.

### Authentication release blocker · P0

- [x] Remove development tokens from signup and recovery responses and the UI in every environment. Send single-use links by SMTP and support rate-limited verification resend.
- [x] Check neutral recovery responses, expiry, replay and concurrent use. Verify SMTP delivery through an isolated local inbox. Confirm production TLS settings with a mocked transport.
- [ ] Verify the deployed HTTPS origin and SMTP relay with a controlled mailbox. Check both messages, including delivery failures and retry. See [SETUP.md](SETUP.md). The API sends in-process with no durable retry queue.

## Phase 2 — Complete shared design foundations · P1

### Tokens, type and surfaces

- [x] Reconcile the design reference, CSS variables and Tailwind mappings. Cover semantic states, auth panels, typography fallbacks, spacing, radius, border and container width.
- [x] Preserve Space Grotesk headings, DM Sans body and Roboto Mono technical labels. Use a logical heading sequence and readable uppercase labels.
- [x] Replace 10px and 11px readable text with at least `text-xs` (0.75rem). Inspect inline styles and other arbitrary sizes. Reflow dense badges and tables.
- [x] Review 186 `shadow-` matches and 3 `backdrop-blur` matches. These are text matches, including variants and illustration effects. Replace decorative elevation with flat surfaces and 1.5px borders. Preserve focus visibility and dialog separation.
- [x] Replace hover shadows with border or background feedback. Remove obsolete transitions, decorative gradients and unused shadow tokens after reference checks.
- [x] Extend contrast coverage to auth, semantic, interactive and focus states. Verify normal text at 4.5:1 and large text and required control boundaries at 3:1.

**Typography baseline** — 86 matches on 85 lines. The table counts matching lines.

| Area | Lines |
| --- | ---: |
| Admin terms | 26 |
| Workspace details | 14 |
| Dashboard | 11 |
| Admin members | 7 |
| Admin venues | 6 |
| Event details | 4 |
| Admin attendance | 3 |
| Digital ID | 3 |
| Scanner | 3 |
| Certificate verification | 3 |
| Landing timeline | 3 |
| Admin drives | 1 |
| Passport | 2 |

### Reuse before adding components

- [x] Review Button, ButtonLink, Badge, Card, SectionHeader, EventCard and PersonCard against actual page requirements.
- [x] Review AuthLayout, AuthInput, PasswordInput, PasswordChecklist and AuthButton. Share field behaviors with non-auth forms where practical.
- [x] Extract repeated field labels, hints, field errors, selects and textareas.
- [x] Extract repeated spinners, skeletons, empty states, retry panels, alerts and status messages.
- [x] Extract confirmation dialogs, responsive table containers, pagination, page headings and filter toolbars where patterns repeat.
- [x] Test applicable disabled, pending, validation, keyboard, focus and mobile states before broad adoption.

**Exit criterion** — Shared controls cover page requirements. Migrated surfaces use tokens, readable type and consistent focus states. Repeat global scans after all page migrations.

### Implementation notes

- Shared fields, busy buttons, native modal dialogs, table regions, pagination, filter toolbars, notices, retry, empty states, skeletons and headings live in the UI component directory. Existing auth imports still work.
- Event filters reset pagination and cancel obsolete requests. The membership screen uses the shared toolbar and pagination controls. Seven admin dialogs use native modal focus management.
- Signed-in navigation switches to a compact menu below 1280px for role-specific links. Guest navigation retains its 768px breakpoint. SiteChrome owns the main landmark.
- Tailwind opacity utilities use CSS color mixing with token values. The permanent light theme is declared on the document. Contrast checks cover 31 token combinations. See the Phase 7 log for rendered checks and limitations.

### Commits

| Phase | Commit | Changes |
| --- | --- | --- |
| 0 | `db3de3e` | Baseline, auth migration, site chrome and required controls |
| 1 | `d805ac4` | Live data, certificate counts, event previews and login return paths |
| 2 | `fd7b1a2` | Shared design system rollout, admin dialogs, responsive navigation and regression checks |
| 3 | `ed7e6de` | Public pages, event registration and hydration |
| 4 | `cb98ac5` | Authentication, single-use email links and recovery |
| 5 | `6360d1f` | Member records, attendance scanner, offline sync and public verification |
| 6 | `4735eba` | Administration, term rollover and committee workspace workflows |
| 7 | `027c5d3` | Keyboard navigation, page landmarks, contrast and responsive review |
| 8 | `1d99355` | Landing cleanup, request freshness, metadata, bundles and Next.js lint rules |
| 9 | `8d3a55d` | Interactive component tests, isolated Playwright journeys, visual references and browser CI |
| 10 | This revision | Release verification, dependency updates, validation feedback and design documentation |

## Phase 3 — Homepage and public pages · P1

### Home `/`

- [x] Retain the new hero direction. Check hierarchy, lattice placement, spacing, session-aware actions and real next-event content at mobile and desktop widths.
- [x] Rebuild About and verified statistics with shared headings and cards. Explain member benefits using the existing activities.
- [x] Replace the static flagship block with upcoming events from the existing list API. Avoid duplicating the featured event. Preserve calendar and archive navigation.
- [x] Add a committee preview from approved team information. Link to the full team page.
- [x] Keep accessible FAQ disclosures and useful section anchors. Remove redundant copy and repeated actions.
- [x] Use a full-width dark branded section for the closing membership action. Respect session and drive state.

### Events

- [x] `/events` — Consolidate both EventCard implementations. Preserve category, date, venue, capacity, status, details, individual ICS download and feed subscription.
- [x] Preserve search, filters, upcoming and past views, pagination and predictable back navigation. Verify mobile controls and loading, empty and retry states.
- [x] `/events/[slug]` — Improve schedule, venue and action hierarchy. Verify anonymous, guest and member paths, cancellation and calendar downloads.
- [x] Exercise open, registered, full, waitlisted, closed and cancelled states. Verify invalid slugs, failed submissions and inline feedback.

### People, information and recovery

- [x] `/team` — Migrate faculty advisory, executive and working-group sections. Use PersonCard only for verified people. Use role cards for unnamed positions and avoid invented portraits.
- [x] `/about` — Preserve accurate CSI and GCET information, simplify repetitive copy and link to events, team and membership.
- [x] `/privacy` and `/terms` — Improve line lengths and document typography. Check footer links and flag unsupported claims for content review.
- [x] Review global error and not-found views. Provide clear recovery actions and test direct links to missing content.

**Exit criterion** — Public pages use consistent shared UI and continue to provide useful navigation when live data is unavailable.

### Follow-up checks before release

- [ ] Confirm the Terms wording on member eligibility against the guest registration flow. Have the branch validate the Privacy statements on data sharing and authorized access before publishing a review date.
- [x] Run registration, cancellation and calendar export against an isolated live database. Verified service calls using a fresh PostgreSQL 18 instance with repository migrations.
- [x] Confirm the event calendar and authentication pages hydrate reliably in the production build. See Phase 10.

## Phase 4 — Authentication · P1

- [x] Verify the split layout, visible home link, hidden global navbar and footer, 48px controls, field labels and required indicators on every auth route.
- [x] Associate errors and instructions with inputs. Verify autocomplete, password toggles, keyboard order, announcements and disabled submissions.
- [x] Match the shared 10–128 character password rules, including uppercase, lowercase, number and special character. Use the same validation on registration and reset.
- [x] Preserve session and API error handling. Keep credentials and tokens out of diagnostics and screenshots.
- [x] `/register` — Check name, email, password, optional enrollment number and phone, validation feedback and verification instructions.
- [x] `/login` — Check credentials, session creation, redirect behavior, unavailable event previews and repeat submission prevention.
- [x] `/forgot-password` — Verify email validation, neutral response and retry.
- [x] `/reset-password` — Verify missing, expired, invalid and valid tokens, password confirmation, completion and return to sign-in.
- [x] `/verify-email` — Verify missing, expired, invalid and valid tokens, resend, countdown and redirect.

**Exit criterion** — All five routes retain their contracts, direct links, success paths and recovery flows.

## Phase 5 — Member and verification journeys · P1

- [x] `/dashboard` — Standardize cards and headings. Check upcoming registrations, activity timeline, verification state, membership actions, ID and passport links and new accounts without activity.
- [x] `/id-card` — Improve identity hierarchy and text size. Preserve QR generation, contrast and quiet space. Test mobile presentation, inactive, expired and unavailable memberships.
- [x] `/passport` — Refine activity and certificate cards. Check downloads, sharing, empty records and visibility of personal details.
- [x] Allow same-origin camera access on the scanner document only. Check camera policy on entry and exit through the navigation.
- [x] `/scanner` — Test mobile camera layout, permission denial, unavailable camera, successful scans, failures and duplicates.
- [x] Verify offline queue persistence, reconnection, synchronization feedback and duplicate prevention.
- [x] `/verify` — Improve code entry, validation and navigation to the correct result.
- [x] `/verify/[code]` and `/verify/passport/[code]` — Distinguish valid, invalid, unavailable and revoked results where supported. Preserve verification logic and restrict visible details to the public response.

- [ ] Test a physical phone camera against a second screen, including low light, focus, rotation and a refreshed QR code. Verify the native share sheet on a supported device.

**Operational notes** — Use HTTPS for the scanner. Open the session while connected. QR passes expire after 60 seconds and the server can reject a delayed scan. Use a rotating code for extended outages and review rejected or conflicting entries after sync. Offline records created before operator tracking remain stored locally and are excluded from automatic sync because their owner is unknown.

**Exit criterion** — Member workflows work across desktop and mobile. Check QR readability with a real device and record any hardware checks still pending.

## Phase 6 — Administration and workspaces · P1

### Administrative routes

- [x] `/admin/attendance` — Review session controls, attendance tables and check-in feedback.
- [x] `/admin/drives` — Check membership windows, date fields and availability indicators against public status.
- [x] `/admin/members` — Check search, filters, member status and administrative actions.
- [x] `/admin/terms` — Reflow dense labels and review lifecycle, archives and rollover confirmation in isolated test data.
- [x] `/admin/venues` — Review forms, scheduling and conflict feedback.
- [x] `/health` — Preserve admin-only page visibility, loading and service feedback. Distinguish UI access from infrastructure probe requirements.
- [x] Across admin pages, standardize cards, filters, tables and actions. Contain scrolling inside wide tables and keep column headers meaningful.
- [x] Test keyboard confirmation, pending, success and failure states. Prevent repeated destructive submissions.
- [x] Verify signed-out, unauthorized and permitted roles against existing access rules and API tests. Preserve server-side authorization.

### Committee workspaces

- [x] `/workspaces` — Standardize committee cards, role information, navigation, empty and unavailable states.
- [x] `/workspaces/[code]` — Extract focused views for tasks, checklists and assets. Preserve role-specific controls and improve mobile layouts.
- [x] Verify permitted, unauthorized, unknown and archived workspaces. Exercise task status changes, checklists and asset interactions.

**Exit criterion** — Authorized users can complete each existing workflow. Restricted users see appropriate feedback without access to protected actions.

## Phase 7 — Accessibility and responsive review · P1

- [x] Check a working skip link, one main landmark, heading order, accessible control names and image alternatives.
- [x] Walk primary journeys with keyboard only. Verify visible focus around sticky headers, mobile menu behavior, Escape dismissal, dialog focus containment and restoration.
- [x] Verify field error associations and live announcements for asynchronous actions. Check status indicators without color.
- [x] Inspect rendered text, controls and focus contrast. Verify reduced motion and zoom at 200% and narrow-screen reflow.
- [x] Test all routes at 360px, 768px and 1440px. Add 320px, 390px, 1024px and 1920px checks for navigation, forms, cards, tables, dialogs and QR views.
- [x] Check for page-level overflow, clipped actions, overlapping headings, inaccessible table columns and off-screen dialogs. Document failures by viewport.

**Exit criterion** — Primary journeys meet the WCAG 2.2 AA review target in manual and automated checks. Record any remaining exceptions.

## Phase 8 — Cleanup, performance and tooling · P2

- [x] Check imports and behavior before removing landing `thread.tsx`, `hero-illustration.tsx`, `hero-headline.tsx`, `auth-action.tsx` and `timeline.tsx`. Migrate useful signed-in actions first.
- [x] Preserve used HeroLattice, Counter and FAQ behavior. Remove unused imports, styles, duplicates and dependencies only after repository-wide reference checks.
- [x] Record production route bundle sizes before migration and compare afterward. Investigate increases, unnecessary client boundaries and duplicate event requests.
- [x] Preserve server rendering for static content. Review cache freshness around drive deadlines. Verify image sizes, font loading, layout stability, hydration and animation cost.
- [x] Verify page metadata, canonical URLs, organization structured data, social previews and private-page indexing behavior. Remove obsolete academic-year references.
- [x] Replace deprecated `next lint` with the ESLint CLI. Ensure Next.js rules run and root and workspace checks agree.
- [x] Add checks for readable text below 12px and decorative shadows or blur. Test positive and negative examples, retain accessible focus styling and wire checks into CI.

**Exit criterion** — No unintended legacy styles, unused implementations or unexplained performance regressions remain.

### Phase 8 production bundle comparison

Next.js 15.5.28 production builds on the same machine, before and after Phase 8. Sizes are rounded by Next.js. First load includes shared code and excludes deferred chunks.

| Route | Route JS before | Route JS after | First load before | First load after |
| --- | ---: | ---: | ---: | ---: |
| `/` | 3.32 kB | 3.82 kB | 110 kB | 110 kB |
| `/about` | 162 B | 162 B | 106 kB | 106 kB |
| `/admin/attendance` | 3.75 kB | 3.75 kB | 139 kB | 139 kB |
| `/admin/drives` | 2.55 kB | 2.55 kB | 137 kB | 137 kB |
| `/admin/members` | 2.91 kB | 2.91 kB | 138 kB | 138 kB |
| `/admin/terms` | 5.43 kB | 5.43 kB | 140 kB | 140 kB |
| `/admin/venues` | 4.5 kB | 4.5 kB | 139 kB | 139 kB |
| `/dashboard` | 5.87 kB | 5.87 kB | 136 kB | 136 kB |
| `/events` | 4.01 kB | 4.01 kB | 114 kB | 114 kB |
| `/events/[slug]` | 4.62 kB | 4.73 kB | 138 kB | 139 kB |
| `/forgot-password` | 1.48 kB | 1.48 kB | 117 kB | 117 kB |
| `/health` | 1.08 kB | 1.08 kB | 136 kB | 136 kB |
| `/id-card` | 14.3 kB | 5.51 kB | 144 kB | 141 kB |
| `/login` | 3.42 kB | 3.42 kB | 119 kB | 119 kB |
| `/passport` | 6.63 kB | 6.63 kB | 137 kB | 137 kB |
| `/privacy` | 173 B | 173 B | 106 kB | 107 kB |
| `/register` | 4.09 kB | 4.09 kB | 143 kB | 143 kB |
| `/reset-password` | 3.13 kB | 3.13 kB | 142 kB | 142 kB |
| `/scanner` | 9 kB | 9 kB | 139 kB | 139 kB |
| `/team` | 173 B | 173 B | 106 kB | 107 kB |
| `/terms` | 173 B | 173 B | 106 kB | 107 kB |
| `/verify` | 3.61 kB | 3.62 kB | 134 kB | 134 kB |
| `/verify-email` | 2.87 kB | 2.87 kB | 118 kB | 119 kB |
| `/verify/[code]` | 133 B | 133 B | 135 kB | 135 kB |
| `/verify/passport/[code]` | 133 B | 133 B | 135 kB | 135 kB |
| `/workspaces` | 1.49 kB | 1.49 kB | 136 kB | 136 kB |
| `/workspaces/[code]` | 6.46 kB | 6.46 kB | 141 kB | 141 kB |

- The home route adds a timer and shared status for enrollment changes. It keeps the activity cards, counter, FAQ and lattice server-rendered. The ID card loads QR generation only for an active membership.
- Event details now cancel abandoned requests and skip cached registration data. The verification form moved behind a server metadata entry point. The other small first-load differences come from shared chunks and rounding. The static team and policy entry points stayed at 173 bytes each.
- The public site origin comes from `PUBLIC_APP_URL` at build time and runtime. Set both to the deployed HTTPS origin. The local test build uses localhost. Event previews use the slug to avoid a second request to the personalized event endpoint.

## Phase 9 — Regression coverage · P1–P2

Add regression tests alongside the corresponding changes. Complete the cross-route suite here.

- [x] Confirm existing web tests cover the API client (3) and offline queue (2).
- [x] Add unit or component tests for validation, password checklist and toggle, drive states, event parsing and availability, genuine zeros, unavailable data, login destinations and permission-aware actions.
- [x] Add component tests for loading, empty, retry, error and disabled states.
- [x] Add a tracked Playwright suite under `tests/browser` and expose a root `npm run test:browser` script. Keep browser tests separate from API end-to-end tests.
- [x] Use deterministic fixtures, isolated accounts and a controlled frontend instance. Include guest, member, committee and administrator contexts.
- [x] Cover home, registration, verification, sign-in, sign-out and password recovery.
- [x] Cover event discovery, filtering, registration, waitlist and cancellation.
- [x] Cover dashboard, ID, public certificate and passport verification, workspace access and admin restrictions.
- [x] Cover keyboard navigation, mobile menus, API outage, recovery and responsive overflow.
- [x] Capture mobile and desktop reference screenshots after design review. Inspect visual changes before updating snapshots.
- [x] Add browser checks to CI and retain actionable failure traces without sensitive data.

**Exit criterion** — Critical journeys have repeatable coverage. Existing web, shared and API tests still pass.

## Phase 10 — Release verification · P3

Run from the repository root using the configured Node and npm versions. Build shared types first. Use an isolated database for API integration tests and controlled fixtures for browser checks.

```powershell
npm.cmd run check:colors
npm.cmd run check:contrast
npm.cmd run check:content
npm.cmd run build:shared
npm.cmd run typecheck
npm.cmd run typecheck:browser
npm.cmd run lint
npm.cmd run test
npm.cmd run build
npm.cmd run audit:deps
git diff --check
git diff --cached --check
```

Use an isolated test database for API E2E. Follow the [browser test setup](tests/browser/README.md) for Chromium. Run the production build and typecheck sequentially because Next.js regenerates route types.

```powershell
npm.cmd run test:e2e --prefix apps/api
npm.cmd run test:browser
```

- [x] Verify all 27 routes, including all five auth URLs, and record role and viewport coverage.
- [x] Confirm all design checks, workspace lint, typecheck, unit tests, API integration tests, browser tests and production builds pass.
- [x] Investigate React hydration error 418. Serving the production React chunk immediately reproduced mismatches inside the shared main element on login, verification, terms and events. Added a Suspense boundary around route children. Two 100-load Chromium runs passed after the change, including checks for blank main content in the second run.
- [x] Inspect dependency findings and review unresolved risks. Check browser console errors, broken navigation and failed requests.
- [x] Repeat typography, decorative shadow and blur scans. Verify no fabricated statistics, events or membership statuses remain.
- [ ] Confirm there are no unresolved P0 or P1 issues. Document any outstanding lower-priority work.
- [x] Review the final Git diff, synchronize DESIGN.md with the implementation and add verification evidence below.

**Definition of done** — The existing CSI journeys work with real data, accessible controls and responsive layouts. Each release claim is supported by recorded checks. Preserve pre-existing work throughout. Publishing, deployment and remote Git operations are separate actions.

### Release evidence

The local checks used Node 24.20.0, npm 11.19.0 and the production Next.js build. Chromium checked 27 page routes at 320, 360, 390, 768, 1024, 1280, 1440 and 1920 CSS pixels. Dynamic segments used sample records. The test used an isolated Nest API and PostgreSQL with fixtures for member records, credential results and scanner sessions. It checked response status, page errors, layout, local navigation targets, headings and main landmarks. The mobile pass also ran axe. No unexpected request failures, page errors, page overflow or axe violations were observed in these states.

| Session | Routes |
| --- | --- |
| Guest (10) | `/`, `/about`, `/team`, `/privacy`, `/terms`, `/events`, `/events/[slug]`, `/verify`, `/verify/[code]`, `/verify/passport/[code]` |
| Signed out (5) | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` |
| Member (3) | `/dashboard`, `/id-card`, `/passport` |
| Administrator (9) | `/scanner`, `/workspaces`, `/workspaces/[code]`, `/health`, `/admin/attendance`, `/admin/drives`, `/admin/members`, `/admin/terms`, `/admin/venues` |

The separate Playwright suite checks committee access and restricted member actions. The review found no remaining hardcoded demo counts, schedules or enrollment status in the public UI. The shared API client now normalizes both supported validation error formats so fields display the whole message.

#### Open release checks

- **P0** — Both local environments use localhost. Confirm the deployed HTTPS origin and actual SMTP delivery for verification and password reset with an approved mailbox, including failure and retry. In-process delivery has no durable queue.
- **P1** — The guest event flow accepts registrations while the current Terms describe member-based allocation. The branch needs to confirm the intended wording and the Privacy statements on access and data sharing. No review date was inferred.
- **P1** — Test QR rotation, focus, low light and native sharing on physical devices. Screen-reader speech and other browser engines have not been validated.
- **P2** — The production dependency audit is clean. The full npm audit reports 27 moderate development dependency findings through glob and minimatch in Jest, Nest CLI and TypeScript ESLint. Review those toolchains separately. Avoid forced Jest downgrades. Hosted CI has not been run from this local checkout.

## Phase commits

Commit each phase separately as soon as its implementation and checks are complete. Include its tests and evidence in the same commit. Record any remaining release checks before starting the next phase.

### Suggested subjects

1. `docs: record frontend audit and implementation backlog`
2. `feat(web): consolidate existing auth and design system changes`
3. `fix(web): correct public data and authentication navigation`
4. `refactor(web): complete shared UI primitives and design tokens`
5. `feat(web): complete homepage and public page redesign`
6. `feat(web): refine authentication workflows`
7. `feat(web): migrate member dashboard and verification pages`
8. `feat(web): migrate administration and committee workspaces`
9. `fix(web): resolve accessibility and responsive regressions`
10. `refactor(web): remove obsolete components and improve performance`
11. `test(web): add component and browser regression coverage`
12. `docs: record final frontend readiness assessment`

## Evidence log

| Date and revision | Checks | Result and limitations |
| --- | --- | --- |
| 2026-12-18 · d0f4561 + local edits | Colors, contrast, content | Passed. 99 files for colors, 6 light-theme pairs, 64 files for content in development warning mode |
| 2026-12-18 · same tree | Web typecheck, lint, Vitest | Typecheck passed. Lint reported no rule violations but warned about deprecated next lint and missing Next plugin detection. 5 tests passed in 2 files |
| 2026-12-18 · same tree | TSX source scans and Git | 31 matches at 10px, 55 at 11px, 186 shadow-prefix matches, 3 backdrop blur matches. Tracked diff whitespace check passed |
| 2026-12-18 · Phases 0–1 | Route migration and inventory | Compared the five old and new auth routes. All 18 pre-existing untracked files remain present. Nothing staged. |
| 2026-12-18 · Phases 0–1 | Unit checks | 21 web tests and 2 focused public-service API tests passed. Prisma count mocked. See [public data tests](tests/unit/web/public-data.spec.ts). |
| 2026-12-18 · Phases 0–1 | Workspace and web checks | Workspace typecheck and lint, color, content, contrast, tracked diff whitespace check and web production build passed. Next.js ESLint plugin warning remains. |
| 2026-12-18 · Phases 0–1 | Production build comparison | First-load JS for home 107 → 109 kB, login 118 → 118 kB, events 111 → 112 kB. Home now fetches live data per request in parallel with a 4-second timeout. |
| 2026-12-18 · Phases 0–1 | Ad hoc Chromium checks with isolated API fixtures | All five auth routes loaded directly and on refresh at 360px. Checked empty, unavailable and open home states, zero counts, signed-in actions, event preview, login failure and retry, event redirect, default and external redirect fallback, past-events filter and verification countdown. One initial hydration error did not recur in three reruns. Preserve coverage in Phase 9. |
| 2026-12-18 · Phase 2 | Workspace lint and typecheck, web production build, design scans, whitespace and 39 web tests | Passed. 105 files checked for colors and 70 for content. No remaining 10px or 11px utilities, decorative shadow classes or backdrop blur. [Design rules](tests/unit/web/design-rules.spec.ts) run in the existing web test job. |
| 2026-12-18 · Phase 2 | Chromium with fixtures at 320, 360, 768, 1024, 1280, 1440, 1536 and 1920px | Home, login, registration, event list, admin terms and members fit without page-level overflow or visible text below 12px in tested states. Corrected an admin navigation overflow of 377px at 768px. |
| 2026-12-18 · Phase 2 | Interaction checks | Verified event retry, empty state, pagination, password visibility and upper length limit, 48px input, focus outline, admin menu Escape, dialog Escape and focus restoration. Repeated Phase 1 auth and public-data smoke checks passed. |
| 2026-12-18 · Phase 3 | Public website and event workflows | Workspace unit tests passed including 41 web tests and 20 focused event API tests. Lint, workspace typecheck, design checks, web build and tracked whitespace checks passed. |
| 2026-12-18 · Phase 3 | Chromium with API fixtures | Checked eight public views at 320, 360, 768 and 1440px. Verified home outage and empty schedules, FAQ keyboard controls, calendar downloads, back navigation, retry, guest registration, member registration, waitlist, cancellation, missing and closed events. See the Phase 10 hydration follow-up. |
| 2026-12-18 · Phase 3 | Isolated PostgreSQL | Verified member registration, guest waitlisting, cancellation, promotion and event ICS generation. |
| 2026-12-18 · Phase 4 | Isolated PostgreSQL and local SMTP inbox | Verified signup, resend, link consumption, replay rejection, login, password reset race and session revocation. No external mail was sent. |
| 2026-12-18 · Phase 4 | Local validation | Workspace tests, lint, typecheck, production web build, color, contrast, content and whitespace checks passed. The focused API run covered 16 authentication and mail tests. |
| 2026-12-18 · Phase 4 | Production Chromium with API fixtures | Checked all five layouts at 320 and 1440px, form dimensions, labels, password validation and keyboard toggle, registration with optional fields, reset recovery, verification resend, countdown, pending login and retry, duplicate submission prevention and event redirect. Verified no-referrer headers and both query and fragment link formats. |
| 2026-12-18 · Phase 5 | Workspace validation | Passed 333 API, 44 web and 116 shared tests, workspace lint and typecheck, production web build, color, contrast, content and whitespace checks. |
| 2026-12-18 · Phase 5 | Chromium with fixture APIs | Checked member pages and verification at 320, 768 and 1440px. Decoded a rendered 360px member ID through a simulated camera. Checked permission denial, unavailable hardware, duplicates, rotating and manual entry, IndexedDB persistence, reconnect and sync, PDF downloads and simulated file sharing. |
| 2026-12-18 · Phase 5 | Temporary PostgreSQL 18 database | Regenerated the stale Prisma client from the existing schema. Checked dashboard, signed ID, session lookup, attendance, replay, duplicate and offline reconciliation, passport aggregation, PDF export and download, public result privacy and revocation. Used isolated storage and ephemeral test signing keys. |
| 2026-12-18 · Phase 6 | Workspace validation | Passed API and web builds, lint, typecheck, color, contrast, content and whitespace checks. All 333 API, 50 web and 116 shared tests passed, including [scheduling and workspace permissions](tests/unit/web/operations.spec.ts). |
| 2026-12-18 · Phase 6 | Chromium with temporary PostgreSQL and local storage | Checked attendance creation, rotating code and closure, drive toggles, member search and approval, health, booking conflicts and changed slots. Verified rollover preview, invalid and repeated confirmation rejection, archive snapshot and current term. Checked tasks, checklist completion and sign-off, asset upload, approval, download (160,000 bytes through a local proxy) and deletion. Sampled 320, 768 and 1440px. |
| 2026-12-18 · Phase 6 | Access and recovery | Verified unknown committees and expired tenure with the API. The service archives academic terms and restricts historical workspace access through tenure. Chromium fixtures covered signed-out and unauthorized routes, attendance-only controls, keyboard submission, duplicate prevention, failed saves and retry. |
| 2026-12-18 · Phase 7 | Chromium and axe-core 4.14.1 | All 27 routes scanned at 360 and 1440px with WCAG A/AA and best-practice rules. No violations reported after fixes. Used signed-out auth pages, signed-in admin navigation, temporary database records and fixture member, QR and verification data. Scans cover sampled states only. |
| 2026-12-18 · Phase 7 | Responsive results | Tested 27 routes at 320, 360, 390, 768, 1024, 1280, 1440 and 1920px. Fixed crowded admin navigation at 1920px, event category contrast flagged at 360px, footer heading order and missing auth skips. Rechecked after fonts and layout settled. No page overflow, clipped actions or heading overlaps detected. Drive dialog fit all seven planned widths at 400px height. |
| 2026-12-18 · Phase 7 | Keyboard and zoom | Checked skip targets, login and password visibility, invalid verification input and linked alert, compact menu focus exit and Escape, drive dialog containment and restoration, and keyboard scrolling of the membership table. Checked 83 tab stops at 320px with reduced motion across events, dashboard, registration, login and ID. At 200% Chromium zoom checked events, dashboard, ID, verification, login and registration. |
| 2026-12-18 · Phase 7 | Regression checks | Passed web build, lint, typecheck, color, contrast, content, whitespace and 505 unit tests (333 API, 56 web, 116 shared). Added [landmark tests](tests/unit/web/landmarks.spec.ts). Actual screen-reader speech, physical devices and other browser engines remain unverified. This review does not certify WCAG conformance. |
| 2026-12-18 · Phase 8 | Production build and checks | Passed typecheck, both lint commands, color, content, contrast, whitespace and 508 unit tests (333 API, 59 web, 116 shared). Both ESLint entry points enabled the same 21 Next rules and rejected an inline synchronous script fixture. Build warning resolved. |
| 2026-12-18 · Phase 8 | Production Chromium with fixture APIs | Verified canonical, organization and social URLs, noindex on sensitive pages, guest and dashboard actions, QR rendering and FAQ state. The enrollment deadline fetched only status. Calendar and event detail each made one request per direct visit. Login uses a separate upcoming-event preview. Valid-looking missing event slugs still receive generic public metadata before the client learns of a 404. |
| 2026-12-18 · Phase 8 | Layout stability | Kept the route Suspense boundary after a trial without it reproduced React 418. Final 30-load check across home, login, verification, terms and events saw no page errors or blank main content. The maximum sampled layout shift score was 0.021 in this run. Aligning event loading and error widths reduced the missing-event sample from 0.227 to 0.039. Checked three font resources on home and no ongoing home animation. These are local measurements. |
| 2026-12-18 · Phase 9 | Unit and component checks | Passed 512 tests (333 API, 63 web, 116 shared). [Interactive tests](tests/unit/web/interactions.spec.ts) exercise password rules, field errors, visibility, loading, disabled submissions, retry, empty results and permission changes. Lint, browser typecheck, design checks and production build passed. Workspace typecheck passed after the build completed. Running both concurrently initially caused missing generated route type errors. |
| 2026-12-18 · Phase 9 | [Playwright](tests/browser/README.md) | All 13 Chromium cases passed via `npm run test:browser` using synthetic guest, member, committee and admin sessions and a loopback fixture server. Tested account flows, events, member records, verification, permissions, keyboard navigation and calendar outage recovery. Reviewed [mobile](tests/browser/references/calendar-360.png) and [desktop](tests/browser/references/calendar-1440.png) calendar screenshots. Updates are disabled by default. |
| 2026-12-18 · Phase 9 | Browser CI | Added an independent Windows job matching the reference platform. Failed runs retain fixture-only traces and screenshot differences for five days. Workflow YAML parsed locally. Both additional runs with CI mode enabled passed all 26 executions. Hosted execution and real API integration remain release checks. |
| 2026-12-18 · Phase 10 | Final unit run | All 513 tests passed (333 API, 64 web, 116 shared). The rate limiter suite failed to start once during concurrent checks. It passed in isolation and in the subsequent full run. Final route review included a second workspace code and found no unmatched internal page links. |
| 2026-12-18 · Phase 10 | API integration | 161 tests in 11 suites passed against a fresh PostgreSQL 18 cluster with temporary storage and separate application and migration roles. The existing PostgreSQL listener occupied port 5432. A disposable source copy changed only the required local test port to 35976 and retained the database name, host and live database checks. The checked-in guard remains unchanged. |
| 2026-12-18 · Phase 10 | Dependency review | Updated Next.js and its ESLint plugin to 15.5.31, cross-spawn to 7.1.2, semver to 7.8.6 and Zod to 4.6.7. Migrated validation options and updated synthetic IDs to conform to stricter UUID validation. Checked [the Zod advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). Updated Vitest to 5.1.2 and aligned the JSX and module configuration. Production npm audit returned zero findings. Full audit returned no high or critical findings. The lockfile passed a dry run of npm ci. |
| 2026-12-18 · Phase 10 | Browser and build | All 13 Playwright cases passed including both reference screenshots and the new field-error assertion. Monorepo build, production web rebuild, lint, both typechecks, color, content and contrast checks passed. The source scan found no 10px or 11px readable text utilities, decorative shadows or backdrop blur. Updated DESIGN.md against the implemented controls, focus, fonts, breakpoints and layouts. |
| Pending | Release approval | See [open release checks](#open-release-checks). No deployment or remote Git operation was performed. |
