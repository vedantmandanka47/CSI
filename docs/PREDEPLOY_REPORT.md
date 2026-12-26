# Version 1 Beta pre-deployment review

**Decision · keep public recruitment closed.** This review covers the Phase 14 rehearsal and the two supplied reports through code commit 855ffd4. [All owner decisions and manual steps](OWNER_CHECKLIST.md) are grouped by responsibility. Policy drafts stay in that checklist. Hosting, production data and third-party services were outside this rehearsal.

## Findings

Paths are relative to apps/api/src (API) and apps/web/src (web) unless otherwise specified.

| # | Finding and status | Files and evidence |
| --- | --- | --- |
| 1 | Shared network throttling · fixed | API modules/auth/auth.controller.ts, events/events.controller.ts and attendance/guest-pass.ts. Configurable network ceilings of 300 for auth and 120 for guests with narrower identity limits. Unit tests and login journeys passed. Campus load remains a field check. |
| 2 | Global 15 MB parsing · fixed | API common/body-limits.ts:4–12. Route tests cover 100 KB defaults and upload-only POST exceptions including awards verification. |
| 3 | Missing logo · disproved. Icon declarations added | Git tracks apps/web/public/brand/csi-logo.png. Web app/layout.tsx and app/app-icon. Live manifest and icon checks passed. |
| 4 | Local-only recovery · implementation complete, remote pending | deploy/crontab:10, deploy/offsite.sh and [setup](PREDEPLOY.md). Shell syntax and local disposable restore passed. Remote encryption round trip and retention are untested. |
| 5 | No outbound alert · implementation complete, receiver pending | scripts/maintenance/uptime.mjs and API common/filters/global-exception.filter.ts. Fixed payloads omit raw errors. Test delivery requires an independent host and endpoint. |
| 6 | Signup disclosure · partial | Web app/(auth)/register/page.tsx:249 links both pages. No approved account consent, versioned record or guardian flow. See owner gates. |
| 7 | Data inventory · updated, review pending | Web app/privacy/page.tsx:22–30 describes actual collection, providers by function, logs, cookies, retention and manual requests. Confirm against host configuration and institutional records. |
| 8 | Fees and disputes · partial | Web app/terms/page.tsx:64 and membership UI describe plan pricing, Treasurer review and mandatory full refund on paid rejection. No additional cancellation policy adopted. |
| 9 | Contact · configuration ready, address pending | Web components/official-contact.tsx:3–16, footer.tsx, privacy and terms. Six isolated render checks for absent, malformed and configured addresses in both layouts. |
| 10 | Public event rendering · fixed | Web lib/public-events.ts, app/events/calendar.tsx and app/events/[slug]/page.tsx. Anonymous HTML, real title and description, no private marker, actual HTTP 404. |
| 11 | Sitemap · fixed | Web app/sitemap.ts and API modules/events/events.service.ts. Published event URL checked in browser suite. Real update times replace synthetic dates. |
| 12 | Structured data · added | Web event and FAQ rendering. Escaped JSON and visible FAQ content. Event markup checked in tests/browser/hardening.spec.ts:25. |
| 13 | Report-only scripts · fixed | Web middleware.ts:3–25 and app/csp-report/route.ts. Browser checks require varying nonces and prohibit inline script permission. Production keeps eval blocked. |
| 14 | Scanner navigation · existing full load confirmed | tests/browser/hardening.spec.ts:2–16 checks dashboard camera denial and new scanner document with self access. Physical camera pending. |
| 15 | Mobile targets · improved | Web components/footer.tsx:103–111 uses 44 px links and larger type. Calendar label corrected after accessibility scan. Admin checks at three widths. Full touch inventory outstanding. |
| 16 | Repository mount · removed | deploy/docker-compose.yml uses explicit images. [systemd is the release path](PREDEPLOY.md). Compose reviewed statically only. |

## Audit evidence

PASS applies to the specified scope. NOT CHECKED indicates missing evidence, including when only a sample was reviewed.

| Check | Result | Evidence and limits |
| --- | --- | --- |
| HTTP access declarations | PASS | [166 handlers with source lines](ROUTE_REVIEW.md). API common/guards/deny-by-default.guard.ts:19–39 and app.module.ts:124–128. |
| Every identifier and permission combination | NOT CHECKED | Sampled API modules/certificates/awards.ts:223, admin/finance.ts:322, workspaces/assets.service.ts:390, workspaces/library.ts:201, passports/controllers/passports.controller.ts:70, certificates/issuance/certificate-issuance.service.ts:487 and events/events.service.ts:535. These checks do not prove every cross-account path. |
| CSRF exemptions | PASS | API modules/auth/auth.controller.ts:91,114,225,249,315 cover new signup, proof tokens and email initiation without session authority. modules/events/events.controller.ts:139 registers a guest independent of signed-in privileges. Login at line 137 now requires the signed handshake. Live login passed. |
| Upload defenses across every format | NOT CHECKED | Sampled modules/admin/finance.ts:101, workspaces/workspace-asset-storage.service.ts:42, assets.service.ts:126, workspaces.controller.ts:447, attendance/roster-file.ts:12 and certificates/templates/asset-manager.service.ts:47. Check each format, path boundary and download disposition before expanding upload access. |
| Spreadsheet formula handling | PASS | API common/utils/spreadsheet.ts:4–30 quotes CSV, guards formula prefixes and uses string cells. |
| Session expiry, password reset revocation and MFA | PASS | API common/middleware/auth.middleware.ts:42 and modules/auth/auth.service.ts:364–374,591,615. Privileged MFA exercised with isolated SMTP. |
| Sample secret rejection | PASS | API config/env.ts:58–105 and environment tests, including QR, database and SMTP examples. |
| Repository and built asset scanning | PASS | .github/workflows/ci.yml:62,127 Gitleaks checks on the prior green hardening run. Automated scans cannot prove all secrets absent. |
| High or critical dependency issues | PASS | npm audit and production audit passed the high threshold. Full audit recorded ten moderate findings. CI definition at .github/workflows/ci.yml:59. |
| Horizontal overflow | PASS | Ten public/account routes and sampled administration at 360, 390 and 768 px. tests/browser/hardening.spec.ts:42. |
| Loading, empty, error and duplicate submission states everywhere | NOT CHECKED | Signup uses validation and pending state at web app/(auth)/register/page.tsx:255–256. Browser journeys cover representative failures and submissions. |
| Keyboard, focus, labels and alternatives | NOT CHECKED | Skip link and keyboard samples passed, tests/browser/hardening.spec.ts:42. No automated axe violations on ten sampled routes at 768 px. Manual dialog and screen reader review remains. |
| Internal links and placeholders | PASS | 16 discovered internal links returned below 400 in local production rehearsal. Content check passed. Web components/official-contact.tsx:6 suppresses missing addresses. |
| Titles and indexing | PASS | Distinct titles on ten pages. Web app/layout.tsx:15 defaults to noindex and app/(auth)/reset-password/layout.tsx:2 retains it. Public metadata in lib/site-metadata.ts:5 opts in. |
| Lighthouse mobile | PASS | Measured on isolated local production builds. Scores below describe this machine only. |

## Local validation

Lint, type checking, production build, 876 unit tests, 213 isolated API integration tests, 49 browser tests, five live journeys, content, contrast, color and high-severity dependency gates passed during hardening. The API integration run preceded the final web-only changes. The recovery drill restored a disposable cluster and replayed erasures. See [release rehearsal](V1_RELEASE.md) for the earlier baseline and rollback procedure.

| Lighthouse mobile | Performance | Accessibility | Best practices | SEO |
| --- | --- | --- | --- | --- |
| Home | 100 | 100 | 96 | 100 |
| Calendar | 99 | 100 | 96 | 100 |
| Robotics lab fixture | 99 | 100 | 96 | 100 |

The initial home and calendar SEO scores were 92. Sending metadata in the initial head fixed the description finding. Disabling the browser schema compiler probe resolved the CSP inspector issue. Lighthouse still counts the anonymous /api/auth/me HTTP 401 as a console error. Authenticated access remains required.
