# Motion plan and route inventory

Baseline f7d4d5d. Routes come from App Router page files. 404 and error boundary are fallback views. Rows represent JSX sites, including conditional branches and shared chrome. A mapped collection has one template row. Runtime labels, permissions and backend responses determine which instances appear. Source line references refer to the baseline. No element is considered verified from source alone.

Non-visual handlers are /version, /csp-report and /app-icon/[size]. Metadata routes are /robots.txt, /sitemap.xml and /manifest.webmanifest. They have no UI to animate.

Controls use 100–250 ms feedback. Pause stops ambient effects. Reduced motion keeps focus and brief fades. Native pickers keep browser behavior. Results must reflect actual application state.

## Recording evidence

The production build manifest matches all 36 page templates below. The review also includes the not-found view and the error boundary, triggered with an invalid synthetic workspace response. The only widths tested for these recordings were 390 × 844 and 1440 × 940 in Chromium. No production data was used.

- All 152 WebM clips decoded with changing frames. This checks file integrity and movement somewhere in a clip, not each interaction. The two follow-up samples taken while paused had identical transforms and opacity on all 76 page/width pairs. After resuming, the transform changed on every pair.
- The first sweep logged 2,199 control observations. It attempted 2,162 actions, including presses released outside, and detected ripple elements on 1,810 presses. Disabled, obscured and interrupted cases do not count as successful operations.
- The dashboard logo sometimes left the page on the dashboard after a click. A dedicated five-run check passed four times and timed out once. Reproduce with the President fixture at /dashboard, wait for the signed-in content, click the desktop brand and check whether / appears within five seconds. Leave this open even if a later suite passes.
- Test coverage excludes real email, money movement, physical camera scanning, external services and irreversible account or governance changes. Permission variants, conditional dialogs and successful server responses are not exhaustively captured. Follow-up recordings supersede the original pause placement, which could overlap the mobile ID card.

[Open the local video review](../test-results/route-motion/index.html). Videos and per-control logs stay outside Git in the ignored test results folder. Follow-ups show the corrected pause rule, additional interactions and mobile header placement. The earlier sweep shows the original quiet-loop pause issue. Some links were pressed and released outside to isolate ink effects. API writes were intercepted with synthetic errors. No live accounts, real emails or payments were used.

An exercised row means that the sweep attempted an interaction with that rendered label. This is a conservative match against source labels. Repeated labels can represent different instances. It does not establish visual correctness, navigation or a successful workflow. Conditional and dynamic controls without a direct match remain unverified. The video review includes raw logs. No row is marked done based on automation alone.

| View | Status | Still to verify | Desktop | Mobile |
|---|---|---|---|---|
| 404 | Not done | Both recovery links pressed. Home navigation did not consistently settle within the observation window. | [Sweep](../test-results/route-motion/01-1440.webm) · [Follow-up](../test-results/route-motion/01-1440-follow.webm) | [Sweep](../test-results/route-motion/01-390.webm) · [Follow-up](../test-results/route-motion/01-390-follow.webm) |
| / | Not done | Hero and FAQ exercised. Registration and calendar handoffs unverified. | [Sweep](../test-results/route-motion/02-1440.webm) · [Follow-up](../test-results/route-motion/02-1440-follow.webm) | [Sweep](../test-results/route-motion/02-390.webm) · [Follow-up](../test-results/route-motion/02-390-follow.webm) |
| /about | Not done | Chapter links pressed. Destination checks incomplete. | [Sweep](../test-results/route-motion/03-1440.webm) · [Follow-up](../test-results/route-motion/03-1440-follow.webm) | [Sweep](../test-results/route-motion/03-390.webm) · [Follow-up](../test-results/route-motion/03-390-follow.webm) |
| /account | Not done | Preference switches and backup form exercised. Verification and revocation not completed. | [Sweep](../test-results/route-motion/04-1440.webm) · [Follow-up](../test-results/route-motion/04-1440-follow.webm) | [Sweep](../test-results/route-motion/04-390.webm) · [Follow-up](../test-results/route-motion/04-390-follow.webm) |
| /admin/attendance | Blocked | No populated attendance session or walk-in mismatch fixture. | [Sweep](../test-results/route-motion/05-1440.webm) · [Follow-up](../test-results/route-motion/05-1440-follow.webm) | [Sweep](../test-results/route-motion/05-390.webm) · [Follow-up](../test-results/route-motion/05-390-follow.webm) |
| /admin/certificates | Blocked | No upload, signature or revocation outcome. | [Sweep](../test-results/route-motion/06-1440.webm) · [Follow-up](../test-results/route-motion/06-1440-follow.webm) | [Sweep](../test-results/route-motion/06-390.webm) · [Follow-up](../test-results/route-motion/06-390-follow.webm) |
| /admin/drives | Not done | No persisted drive edit or approval. | [Sweep](../test-results/route-motion/07-1440.webm) · [Follow-up](../test-results/route-motion/07-1440-follow.webm) | [Sweep](../test-results/route-motion/07-390.webm) · [Follow-up](../test-results/route-motion/07-390-follow.webm) |
| /admin/event-planning | Not done | No complete proposal, venue and publication sequence. | [Sweep](../test-results/route-motion/08-1440.webm) · [Follow-up](../test-results/route-motion/08-1440-follow.webm) | [Sweep](../test-results/route-motion/08-390.webm) · [Follow-up](../test-results/route-motion/08-390-follow.webm) |
| /admin/finance | Not done | No settled expense or completed export. | [Sweep](../test-results/route-motion/09-1440.webm) · [Follow-up](../test-results/route-motion/09-1440-follow.webm) | [Sweep](../test-results/route-motion/09-390.webm) · [Follow-up](../test-results/route-motion/09-390-follow.webm) |
| /admin/handover | Blocked | No final transfer or archive fixture. | [Sweep](../test-results/route-motion/10-1440.webm) · [Follow-up](../test-results/route-motion/10-1440-follow.webm) | [Sweep](../test-results/route-motion/10-390.webm) · [Follow-up](../test-results/route-motion/10-390-follow.webm) |
| /admin/members | Not done | No applied application decision or member import. | [Sweep](../test-results/route-motion/11-1440.webm) · [Follow-up](../test-results/route-motion/11-1440-follow.webm) | [Sweep](../test-results/route-motion/11-390.webm) · [Follow-up](../test-results/route-motion/11-390-follow.webm) |
| /admin/payments | Not done | Some fee controls were covered during the sweep. No approved payment or refund. | [Sweep](../test-results/route-motion/12-1440.webm) · [Follow-up](../test-results/route-motion/12-1440-follow.webm) | [Sweep](../test-results/route-motion/12-390.webm) · [Follow-up](../test-results/route-motion/12-390-follow.webm) |
| /admin/people | Not done | Synthetic accounts only. Account deletion and role changes not persisted. | [Sweep](../test-results/route-motion/13-1440.webm) · [Follow-up](../test-results/route-motion/13-1440-follow.webm) | [Sweep](../test-results/route-motion/13-390.webm) · [Follow-up](../test-results/route-motion/13-390-follow.webm) |
| /admin/settings | Not done | No applied policy changes. Conditional rules not exhausted. | [Sweep](../test-results/route-motion/14-1440.webm) · [Follow-up](../test-results/route-motion/14-1440-follow.webm) | [Sweep](../test-results/route-motion/14-390.webm) · [Follow-up](../test-results/route-motion/14-390-follow.webm) |
| /admin/terms | Not done | No completed annual transition or history fixture. | [Sweep](../test-results/route-motion/15-1440.webm) · [Follow-up](../test-results/route-motion/15-1440-follow.webm) | [Sweep](../test-results/route-motion/15-390.webm) · [Follow-up](../test-results/route-motion/15-390-follow.webm) |
| /admin/venues | Not done | No persisted booking or conflict outcome. | [Sweep](../test-results/route-motion/16-1440.webm) · [Follow-up](../test-results/route-motion/16-1440-follow.webm) | [Sweep](../test-results/route-motion/16-390.webm) · [Follow-up](../test-results/route-motion/16-390-follow.webm) |
| /dashboard | Not done | Applicant, renewal and role variants incomplete. Logo return was intermittent. | [Sweep](../test-results/route-motion/17-1440.webm) · [Follow-up](../test-results/route-motion/17-1440-follow.webm) | [Sweep](../test-results/route-motion/17-390.webm) · [Follow-up](../test-results/route-motion/17-390-follow.webm) |
| /documents | Not done | Revision history and document approval incomplete. | [Sweep](../test-results/route-motion/18-1440.webm) · [Follow-up](../test-results/route-motion/18-1440-follow.webm) | [Sweep](../test-results/route-motion/18-390.webm) · [Follow-up](../test-results/route-motion/18-390-follow.webm) |
| /events | Not done | Not every filter, empty result and calendar combination exercised. | [Sweep](../test-results/route-motion/19-1440.webm) · [Follow-up](../test-results/route-motion/19-1440-follow.webm) | [Sweep](../test-results/route-motion/19-390.webm) · [Follow-up](../test-results/route-motion/19-390-follow.webm) |
| /events/[slug] | Not done | One published event only. Full and cancelled variants missing. | [Sweep](../test-results/route-motion/20-1440.webm) · [Follow-up](../test-results/route-motion/20-1440-follow.webm) | [Sweep](../test-results/route-motion/20-390.webm) · [Follow-up](../test-results/route-motion/20-390-follow.webm) |
| /forgot-password | Not done | No email delivered. Successful reset request unverified. | [Sweep](../test-results/route-motion/21-1440.webm) · [Follow-up](../test-results/route-motion/21-1440-follow.webm) | [Sweep](../test-results/route-motion/21-390.webm) · [Follow-up](../test-results/route-motion/21-390-follow.webm) |
| /health | Not done | Healthy fixture only. Outage and recovery not both captured. | [Sweep](../test-results/route-motion/22-1440.webm) · [Follow-up](../test-results/route-motion/22-1440-follow.webm) | [Sweep](../test-results/route-motion/22-390.webm) · [Follow-up](../test-results/route-motion/22-390-follow.webm) |
| /id-card | Blocked | Synthetic QR only. Physical scanning and expiry not verified. | [Sweep](../test-results/route-motion/23-1440.webm) · [Follow-up](../test-results/route-motion/23-1440-follow.webm) | [Sweep](../test-results/route-motion/23-390.webm) · [Follow-up](../test-results/route-motion/23-390-follow.webm) |
| /login | Not done | Validation exercised. No successful MFA or recovery session. | [Sweep](../test-results/route-motion/24-1440.webm) · [Follow-up](../test-results/route-motion/24-1440-follow.webm) | [Sweep](../test-results/route-motion/24-390.webm) · [Follow-up](../test-results/route-motion/24-390-follow.webm) |
| /passport | Not done | No completed passport generation or PDF download. | [Sweep](../test-results/route-motion/25-1440.webm) · [Follow-up](../test-results/route-motion/25-1440-follow.webm) | [Sweep](../test-results/route-motion/25-390.webm) · [Follow-up](../test-results/route-motion/25-390-follow.webm) |
| /privacy | Not done | Reading view captured. Shared links not all followed. | [Sweep](../test-results/route-motion/26-1440.webm) · [Follow-up](../test-results/route-motion/26-1440-follow.webm) | [Sweep](../test-results/route-motion/26-390.webm) · [Follow-up](../test-results/route-motion/26-390-follow.webm) |
| /register | Not done | Field entry and validation exercised. No successful signup. | [Sweep](../test-results/route-motion/27-1440.webm) · [Follow-up](../test-results/route-motion/27-1440-follow.webm) | [Sweep](../test-results/route-motion/27-390.webm) · [Follow-up](../test-results/route-motion/27-390-follow.webm) |
| /reset-password | Not done | Missing and synthetic token states. No successful password change. | [Sweep](../test-results/route-motion/28-1440.webm) · [Follow-up](../test-results/route-motion/28-1440-follow.webm) | [Sweep](../test-results/route-motion/28-390.webm) · [Follow-up](../test-results/route-motion/28-390-follow.webm) |
| /scanner | Blocked | No camera or physical QR. Manual mismatch paths incomplete. | [Sweep](../test-results/route-motion/29-1440.webm) · [Follow-up](../test-results/route-motion/29-1440-follow.webm) | [Sweep](../test-results/route-motion/29-390.webm) · [Follow-up](../test-results/route-motion/29-390-follow.webm) |
| /team | Not done | Default directory only. Not every role and navigation state verified. | [Sweep](../test-results/route-motion/30-1440.webm) · [Follow-up](../test-results/route-motion/30-1440-follow.webm) | [Sweep](../test-results/route-motion/30-390.webm) · [Follow-up](../test-results/route-motion/30-390-follow.webm) |
| /terms | Not done | Shared links not all followed. | [Sweep](../test-results/route-motion/31-1440.webm) · [Follow-up](../test-results/route-motion/31-1440-follow.webm) | [Sweep](../test-results/route-motion/31-390.webm) · [Follow-up](../test-results/route-motion/31-390-follow.webm) |
| /verify | Not done | Synthetic PDF only. No verified signed document. | [Sweep](../test-results/route-motion/32-1440.webm) · [Follow-up](../test-results/route-motion/32-1440-follow.webm) | [Sweep](../test-results/route-motion/32-390.webm) · [Follow-up](../test-results/route-motion/32-390-follow.webm) |
| /verify-email | Not done | Synthetic link only. No successful confirmation. | [Sweep](../test-results/route-motion/33-1440.webm) · [Follow-up](../test-results/route-motion/33-1440-follow.webm) | [Sweep](../test-results/route-motion/33-390.webm) · [Follow-up](../test-results/route-motion/33-390-follow.webm) |
| /verify/[code] | Not done | Single code result. Invalid and revoked variants incomplete. | [Sweep](../test-results/route-motion/34-1440.webm) · [Follow-up](../test-results/route-motion/34-1440-follow.webm) | [Sweep](../test-results/route-motion/34-390.webm) · [Follow-up](../test-results/route-motion/34-390-follow.webm) |
| /verify/passport/[code] | Not done | Single passport result. Invalid and expired variants incomplete. | [Sweep](../test-results/route-motion/35-1440.webm) · [Follow-up](../test-results/route-motion/35-1440-follow.webm) | [Sweep](../test-results/route-motion/35-390.webm) · [Follow-up](../test-results/route-motion/35-390-follow.webm) |
| /workspaces | Not done | Two committees only. Single-assignment redirect and empty states missing. | [Sweep](../test-results/route-motion/36-1440.webm) · [Follow-up](../test-results/route-motion/36-1440-follow.webm) | [Sweep](../test-results/route-motion/36-390.webm) · [Follow-up](../test-results/route-motion/36-390-follow.webm) |
| /workspaces/[code] | Not done | Fixture switching tested. No full task and upload lifecycle. | [Sweep](../test-results/route-motion/37-1440.webm) · [Follow-up](../test-results/route-motion/37-1440-follow.webm) | [Sweep](../test-results/route-motion/37-390.webm) · [Follow-up](../test-results/route-motion/37-390-follow.webm) |
| error boundary | Not done | Malformed fixture triggers the fallback. Recovery to a healthy view unverified. | [Sweep](../test-results/route-motion/38-1440.webm) · [Follow-up](../test-results/route-motion/38-1440-follow.webm) | [Sweep](../test-results/route-motion/38-390.webm) · [Follow-up](../test-results/route-motion/38-390-follow.webm) |

## 404

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Card · Card (app/not-found.tsx:7) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · Go home (app/not-found.tsx:12) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Event calendar (app/not-found.tsx:13) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | Hero only | Hero drift | Pause and resume | Pause and resume measured |
| Button · {paused ? 'Play background motion' : 'Pause background motion'} (components/landing/hero-shapes.tsx:15) | Press and ink | Hero drift | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Status · div (components/landing/drive-status.tsx:60) | Native or static | Hero drift | Status fade | Not verified |
| Status · div (components/auth/account-actions.tsx:15) | Native or static | Hero drift | Status fade | Not verified |
| Loading · Checking session (components/auth/account-actions.tsx:16) | Native or static | Shimmer | Loading cue | Not verified |
| Link · {isAuthenticated ? 'Open dashboard' : 'Create an account'} (components/auth/account-actions.tsx:23) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · Sign in (components/auth/account-actions.tsx:32) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| Card · Card (components/ui/event-card.tsx:22) | Section reveal | Hero drift | Reveal, elevation and press if actionable | Not verified |
| Link · {`${action} — ${event.title}`} (components/ui/event-card.tsx:48) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · {`Add to calendar — ${event.title}`} (components/ui/event-card.tsx:49) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Card · Card (app/page.tsx:101) | Section reveal | Hero drift | Reveal, elevation and press if actionable | Not verified |
| Error · {events ? 'No upcoming events are scheduled.' : 'Upcoming events are temporarily (app/page.tsx:103) | Native or static | Hero drift | Alert reveal | Not verified |
| Link · View calendar (app/page.tsx:106) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · Explore past events (app/page.tsx:124) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| Link · Subscribe to calendar (.ics) (app/page.tsx:125) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| Card · {item.description && ( &lt;div className="mt-1 text-xs text-text-muted">{item.de (components/landing/counter.tsx:18) | Section reveal | Hero drift | Reveal, elevation and press if actionable | Not verified |
| Error · Temporarily unavailable (components/landing/counter.tsx:26) | Native or static | Hero drift | Alert reveal | Not verified |
| Error · Branch statistics are temporarily unavailable. (app/page.tsx:133) | Native or static | Hero drift | Alert reveal | Not verified |
| Card · Card (app/page.tsx:143) | Section reveal | Hero drift | Reveal, elevation and press if actionable | Not verified |
| List · {activity.deliverables.map((item) => ( &lt;li key={item} className="flex items-c (app/page.tsx:148) | Native or static | Hero drift | Item entry, removal and move | Not verified |
| Card · {['core', 'subcore', 'finance'].map((role) => { const names = roster .filter((a) (components/landing/committee-grid.tsx:91) | Section reveal | Hero drift | Reveal, elevation and press if actionable | Not verified |
| Accordion · details (components/landing/faq-section.tsx:8) | Native or static | Hero drift | Expand and collapse | Not verified |
| Toggle · summary (components/landing/faq-section.tsx:12) | Press and ink | Hero drift | Ink and press | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Hero drift | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Hero drift | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Hero drift | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Hero drift | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Hero drift | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Hero drift | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Hero drift | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Hero drift | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Hero drift | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Hero drift | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Hero drift | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Hero drift | Focus, press and ink | Not verified |

## /about

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Card · Card (app/about/page.tsx:31) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Navigation · Explore the branch (app/about/page.tsx:38) | Native or static | Drifting motif | Move selection, press | Not verified |
| Link · Find an event (app/about/page.tsx:39) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Meet the committees (app/about/page.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Membership information (app/about/page.tsx:41) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /account

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · Dashboard (app/account/page.tsx:27) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Card · {notice} (components/personal-home.tsx:92) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Form · form (components/personal-home.tsx:99) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Switch · feed (components/personal-home.tsx:112) | Slide | Drifting motif | Spring and stretch | Not verified |
| Switch · email (components/personal-home.tsx:116) | Slide | Drifting motif | Spring and stretch | Not verified |
| Button · Save notifications (components/personal-home.tsx:120) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · Use branch defaults (components/personal-home.tsx:123) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Error · {error} (app/account/page.tsx:87) | Native or static | Drifting motif | Alert reveal | Not verified |
| Status · {message} (app/account/page.tsx:88) | Native or static | Drifting motif | Status fade | Not verified |
| Loading · Loading account… (app/account/page.tsx:89) | Native or static | Shimmer | Loading cue | Not verified |
| Card · Card (app/account/page.tsx:92) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Form · {pending ? ( &lt;Input key="code" name="code" id="code" label="Six-digit verific (app/account/page.tsx:99) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Six-digit verification code (app/account/page.tsx:109) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · {account.backupEmail ? 'New recovery email' : 'Backup email'} (app/account/page.tsx:121) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Current password (app/account/page.tsx:128) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Button · {pending ? 'Verify address' : 'Send verification code'} (app/account/page.tsx:138) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Start over (app/account/page.tsx:142) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · Card (app/account/page.tsx:156) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| List · {account.sessions.map((s) => ( &lt;li key={s.id} className="space-y-2 py-4"> &lt (app/account/page.tsx:159) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Button · End session (app/account/page.tsx:168) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Sign in to manage your account (app/account/page.tsx:39) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Drifting motif | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /admin/attendance

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Link · Open scanner (app/admin/attendance/page.tsx:41) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Empty · No published events (app/admin/attendance/page.tsx:51) | Native or static | Quiet pulse | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Quiet pulse | Status fade | Not verified |
| Dropdown · Event (app/admin/attendance/page.tsx:54) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Navigation · Pagination (components/ui/data-view.tsx:20) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Previous (components/ui/data-view.tsx:21) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Next (components/ui/data-view.tsx:27) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · {r.manage && r.mode === 'list' && ( &lt;ImportList path={path} revision={r.revis (app/admin/attendance/records.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Button · Refresh attendance (app/admin/attendance/records.tsx:56) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Accordion · details (app/admin/attendance/records.tsx:250) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Import registration list (app/admin/attendance/records.tsx:251) | Press and ink | Quiet pulse | Ink and press | Not verified |
| Input · Preview file (app/admin/attendance/records.tsx:257) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| List · {preview.sample.map((row) => ( &lt;li key={row.email // row.enrollment}> {row.em (app/admin/attendance/records.tsx:284) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Button · Replace registration list (app/admin/attendance/records.tsx:291) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Review (app/admin/attendance/records.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Accordion · details (app/admin/attendance/records.tsx:84) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Verified check-ins (app/admin/attendance/records.tsx:85) | Press and ink | Quiet pulse | Ink and press | Not verified |
| List · {data.records.map((row) => ( &lt;li key={row.id} className="py-2"> {description( (app/admin/attendance/records.tsx:86) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Button · Withdraw check-in (app/admin/attendance/records.tsx:91) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Accordion · {data.rejected.map((row) => ( &lt;p className="py-2" key={row.id}> {description( (app/admin/attendance/records.tsx:101) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Rejected check-ins (app/admin/attendance/records.tsx:102) | Press and ink | Quiet pulse | Ink and press | Not verified |
| Button · Restore check-in (app/admin/attendance/records.tsx:106) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dialog · {title} (components/operations.tsx:144) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Form · {feedback} (components/operations.tsx:145) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Button · Cancel (components/operations.tsx:159) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {confirm} (components/operations.tsx:162) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Reason for correction (app/admin/attendance/records.tsx:133) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Checkbox · input (app/admin/attendance/records.tsx:142) | Native or static | Quiet pulse | Draw check | Not verified |
| Button · Configure export fields (app/admin/attendance/records.tsx:147) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Checkbox · input (app/admin/attendance/records.tsx:217) | Native or static | Quiet pulse | Draw check | Not verified |
| Link · {format === 'csv' ? 'CSV' : 'Excel'} (app/admin/attendance/records.tsx:227) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Checkbox · field (app/admin/attendance/records.tsx:162) | Native or static | Quiet pulse | Draw check | Not verified |
| Dropdown · Decision (app/admin/attendance/records.tsx:189) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · Reason for decision (app/admin/attendance/records.tsx:194) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Checkbox · input (app/admin/attendance/records.tsx:203) | Native or static | Quiet pulse | Draw check | Not verified |
| Button · Create session (app/admin/attendance/page.tsx:94) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · Refresh sessions (app/admin/attendance/page.tsx:95) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Success · {message} (app/admin/attendance/page.tsx:99) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Card · {feedback} {data?.data.is_open ? ( &lt;> &lt;p>Rotating code&lt;/p> &lt;p classN (app/admin/attendance/page.tsx:247) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Empty · No sessions for this event (app/admin/attendance/page.tsx:104) | Native or static | Quiet pulse | Fade in | Not verified |
| Card · Card (app/admin/attendance/page.tsx:106) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Table · table (app/admin/attendance/page.tsx:108) | Native or static | Quiet pulse | Row entry, removal and move | Not verified |
| Button · View (app/admin/attendance/page.tsx:136) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {s.is_open ? 'Close' : 'Open'} (app/admin/attendance/page.tsx:145) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Session name (app/admin/attendance/page.tsx:189) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Dropdown · Eligible audience (app/admin/attendance/page.tsx:197) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · Starts (local time) (app/admin/attendance/page.tsx:204) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Ends (local time) (app/admin/attendance/page.tsx:212) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/certificates

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Success · No planned events yet. (app/admin/certificates/page.tsx:59) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Dropdown · Event (app/admin/certificates/page.tsx:62) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Button · {label ?? labels[action]} (app/admin/certificates/page.tsx:98) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · {started && &lt;p>Issuance has started. The event setting is locked.&lt;/p>} {!r (app/admin/certificates/page.tsx:108) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Success · Email delivery is paused. (app/admin/certificates/page.tsx:122) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Button · Refresh tasks (app/admin/certificates/page.tsx:128) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Card · Card (app/admin/certificates/page.tsx:137) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Download draft (app/admin/certificates/page.tsx:160) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Download signed PDF (app/admin/certificates/page.tsx:168) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Dialog · {title} (components/operations.tsx:144) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Form · {feedback} (components/operations.tsx:145) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Button · Cancel (components/operations.tsx:159) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {confirm} (components/operations.tsx:162) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · {'Unsigned PDF up to ' + r.maxMB + ' MB'} (app/admin/certificates/page.tsx:224) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Checkbox · input (app/admin/certificates/page.tsx:237) | Native or static | Quiet pulse | Draw check | Not verified |
| Input · Reason (app/admin/certificates/page.tsx:242) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/drives

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Link · Configure membership fees and GPay before opening (app/admin/drives/page.tsx:15) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Success · {message} (app/admin/drives/page.tsx:37) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Button · Create membership window (app/admin/drives/page.tsx:39) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · Card (app/admin/drives/page.tsx:44) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Button · Edit dates (app/admin/drives/page.tsx:53) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · {d.is_open ? 'Disable' : 'Enable'} (app/admin/drives/page.tsx:56) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dialog · {title} (components/operations.tsx:144) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Form · {feedback} (components/operations.tsx:145) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Button · Cancel (components/operations.tsx:159) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {confirm} (components/operations.tsx:162) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Opens (app/admin/drives/page.tsx:96) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Closes (app/admin/drives/page.tsx:105) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/event-planning

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Input · Search proposals (app/admin/event-planning/page.tsx:132) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Button · New proposal (app/admin/event-planning/page.tsx:139) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Card · Card (app/admin/event-planning/page.tsx:141) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Accordion · details (app/admin/event-planning/page.tsx:142) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Venue calendar · {slots.length} reserved dates (app/admin/event-planning/page.tsx:143) | Press and ink | Quiet pulse | Ink and press | Not verified |
| Dropdown · Filter venue (app/admin/event-planning/page.tsx:147) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Success · Tentative and confirmed reservations in Indian Standard Time. The college approv (app/admin/event-planning/page.tsx:160) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Dialog · {title} (components/operations.tsx:144) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Form · {feedback} (components/operations.tsx:145) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Button · Cancel (components/operations.tsx:159) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {confirm} (components/operations.tsx:162) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dropdown · Responsible committee (app/admin/event-planning/page.tsx:198) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · Requesting professor (app/admin/event-planning/page.tsx:212) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Event title (app/admin/event-planning/page.tsx:220) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Dropdown · Format (app/admin/event-planning/page.tsx:228) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · Public description (app/admin/event-planning/page.tsx:235) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Announced skills (app/admin/event-planning/page.tsx:244) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Dropdown · Venue (app/admin/event-planning/page.tsx:93) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · Start (IST) (app/admin/event-planning/page.tsx:101) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · End (IST) (app/admin/event-planning/page.tsx:102) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Occurrences (app/admin/event-planning/page.tsx:254) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Days apart (app/admin/event-planning/page.tsx:264) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Sponsors (app/admin/event-planning/page.tsx:275) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Guest requirements (app/admin/event-planning/page.tsx:283) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Workshop questions or notes (app/admin/event-planning/page.tsx:291) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Workflow (app/admin/event-planning/page.tsx:299) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Empty · No matching proposals. (app/admin/event-planning/page.tsx:312) | Native or static | Quiet pulse | Fade in | Not verified |
| Card · {p.reason && &lt;Notice>{p.reason}&lt;/Notice>} {step && ( &lt;form className="f (app/admin/event-planning/page.tsx:322) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Success · {p.reason} (app/admin/event-planning/page.tsx:332) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Accordion · details (app/admin/event-planning/page.tsx:333) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Proposal and workflow (app/admin/event-planning/page.tsx:334) | Press and ink | Quiet pulse | Ink and press | Not verified |
| Link · Download proposal (app/admin/event-planning/page.tsx:352) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Button · Use as template (app/admin/event-planning/page.tsx:366) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {step === 'endorse' ? 'Send to leadership' : 'Approve proposal'} (app/admin/event-planning/page.tsx:371) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Reserve {d.count} {d.count === 1 ? 'date' : 'dates'} (app/admin/event-planning/page.tsx:379) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Form · form (app/admin/event-planning/page.tsx:388) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Input · Revision reason (app/admin/event-planning/page.tsx:398) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Button · Return for changes (app/admin/event-planning/page.tsx:399) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {name === 'registration' ? 'Registration settings' : labels[name]} (app/admin/event-planning/page.tsx:438) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Published · View event (app/admin/event-planning/page.tsx:455) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · {e.budget ? 'Budget · ' + e.budget.state + ' · INR ' + (e.budget.paise / 100).to (app/admin/event-planning/page.tsx:465) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Success · Notify external participants through the registration platform. CSI can only rea (app/admin/event-planning/page.tsx:478) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Checkbox · input (app/admin/event-planning/page.tsx:492) | Native or static | Quiet pulse | Draw check | Not verified |
| Input · College approval reference (app/admin/event-planning/page.tsx:542) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Success · The new date will be private until confirmed, configured and published again. (app/admin/event-planning/page.tsx:560) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Input · Reason (app/admin/event-planning/page.tsx:565) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · External registration URL (app/admin/event-planning/page.tsx:577) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Eligibility (app/admin/event-planning/page.tsx:586) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Capacity (app/admin/event-planning/page.tsx:594) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Opens (IST) (app/admin/event-planning/page.tsx:603) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Closes (IST) (app/admin/event-planning/page.tsx:611) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Dropdown · Attendance check (app/admin/event-planning/page.tsx:619) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Checkbox · walkIns (app/admin/event-planning/page.tsx:624) | Native or static | Quiet pulse | Draw check | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/finance

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Loading · Loading finances… (app/admin/finance/page.tsx:72) | Native or static | Shimmer | Loading cue | Not verified |
| Card · Card (app/admin/finance/page.tsx:127) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Card · Card (app/admin/finance/page.tsx:133) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Navigation · Finance sections (app/admin/finance/page.tsx:157) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · {t} (app/admin/finance/page.tsx:159) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Success · {message} (app/admin/finance/page.tsx:172) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Card · {a.president && ( &lt;> &lt;p> At close, the next opening balance will be {money (app/admin/finance/page.tsx:174) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Dropdown · Download statement (app/admin/finance/page.tsx:175) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Link · {f === 'xlsx' ? 'Excel' : f.toUpperCase()} (app/admin/finance/page.tsx:190) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Button · Close financial period (app/admin/finance/page.tsx:206) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Dropdown · Filter requests by event (app/admin/finance/page.tsx:214) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Card · Card (app/admin/finance/page.tsx:228) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Button · New {labels[k].toLowerCase()} (app/admin/finance/page.tsx:238) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Empty · No matching requests. (app/admin/finance/page.tsx:248) | Native or static | Quiet pulse | Fade in | Not verified |
| Card · {e.originalId && ( &lt;p> Linked to {original(e.originalId)} · {e.originalId} &l (app/admin/finance/page.tsx:252) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Download receipt (app/admin/finance/page.tsx:279) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · {e.state === 'overrun' ? 'Review overrun' : 'Review request'} (app/admin/finance/page.tsx:291) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Reject (app/admin/finance/page.tsx:302) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Accordion · {data.fees.map((f) => ( &lt;p className="break-all py-2" key={f.id}> {f.date.sli (app/admin/finance/page.tsx:314) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Approved membership payments ( {data.fees.length} ) (app/admin/finance/page.tsx:315) | Press and ink | Quiet pulse | Ink and press | Not verified |
| Dialog · {title} (components/operations.tsx:144) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Form · {feedback} (components/operations.tsx:145) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Button · Cancel (components/operations.tsx:159) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {confirm} (components/operations.tsx:162) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Period name (app/admin/finance/page.tsx:384) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Reason (app/admin/finance/page.tsx:403) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Dropdown · {dialog.kind === 'receipt' ? 'Sponsor commitment' : 'Original entry'} (app/admin/finance/page.tsx:416) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Dropdown · Event (app/admin/finance/page.tsx:448) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · { dialog.kind === 'pledge' ? 'Sponsor and commitment' : 'Description or referenc (app/admin/finance/page.tsx:465) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Amount in INR (app/admin/finance/page.tsx:477) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Receipt (app/admin/finance/page.tsx:491) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/handover

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Success · Saved for transfer ( {kept.length} ) · {kept.map((i) => i.title).join(', ') // ' (components/handover.tsx:56) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Error · Resolve {r.pending} pending financial requests or carry their unfinished events  (components/handover.tsx:61) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Link · Download annual CSV (components/handover.tsx:66) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Navigation · {data.president && &lt;Link href="/admin/terms">Term rollover&lt;/Link>} (components/handover.tsx:84) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Link · Attendance (components/handover.tsx:85) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Financial statements (components/handover.tsx:86) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Term rollover (components/handover.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Form · {data.report.items.map((i) => ( &lt;article key={i.id} className="space-y-2 roun (components/handover.tsx:89) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Checkbox · carry (components/handover.tsx:109) | Native or static | Quiet pulse | Draw check | Not verified |
| Link · Download {i.title} ZIP (components/handover.tsx:116) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Button · Save transfer choices (components/handover.tsx:123) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Download {h.term.code} annual CSV (components/handover.tsx:132) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/members

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Link · Manage accounts (app/admin/members/page.tsx:39) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · President settings (app/admin/members/page.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Recruitment windows (app/admin/members/page.tsx:42) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Card · {message && &lt;Notice>{message}&lt;/Notice>} {feedback} {data && (!data.data.le (app/admin/members/page.tsx:47) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Input · Name, email or enrollment number (app/admin/members/page.tsx:49) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Dropdown · Status (app/admin/members/page.tsx:60) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Success · {message} (app/admin/members/page.tsx:75) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Empty · No matching applications (app/admin/members/page.tsx:79) | Native or static | Quiet pulse | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Quiet pulse | Status fade | Not verified |
| Status · {data.meta.total} matching records (app/admin/members/page.tsx:82) | Native or static | Quiet pulse | Status fade | Not verified |
| Table · table (app/admin/members/page.tsx:86) | Native or static | Quiet pulse | Row entry, removal and move | Not verified |
| Button · Approve (app/admin/members/page.tsx:122) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Reject (app/admin/members/page.tsx:125) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Pagination (components/ui/data-view.tsx:20) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Previous (components/ui/data-view.tsx:21) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Next (components/ui/data-view.tsx:27) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dialog · {title} (components/operations.tsx:144) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Form · {feedback} (components/operations.tsx:145) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Button · Cancel (components/operations.tsx:159) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {confirm} (components/operations.tsx:162) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Reason for rejection (app/admin/members/page.tsx:173) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/payments

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Error · Leadership or Treasurer access required. (app/admin/payments/page.tsx:117) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Link · Branch finances (app/admin/payments/page.tsx:133) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Success · {message} (app/admin/payments/page.tsx:136) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Card · Card (app/admin/payments/page.tsx:139) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Card · {data.drive ? ( &lt;Terms drive={data.drive} reload={done('Payment settings save (app/admin/payments/page.tsx:146) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Schedule drive (app/admin/payments/page.tsx:147) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Accordion · details (app/admin/payments/page.tsx:34) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Fees, GPay QR and closing rules (app/admin/payments/page.tsx:35) | Press and ink | Quiet pulse | Ink and press | Both widths exercised |
| Form · {children} {error && &lt;Notice error>{error}&lt;/Notice>} (components/membership.tsx:62) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Error · {error} (components/membership.tsx:80) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Button · {label} (components/membership.tsx:81) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Treasurer’s UPI ID (app/admin/payments/page.tsx:49) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Input · Years (app/admin/payments/page.tsx:59) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Input · Fee (INR) (app/admin/payments/page.tsx:69) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Button · Add duration (app/admin/payments/page.tsx:82) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · Remove last duration (app/admin/payments/page.tsx:89) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Checkbox · finish (app/admin/payments/page.tsx:98) | Native or static | Quiet pulse | Draw check | Not verified |
| Success · Schedule a membership drive before adding fees. (app/admin/payments/page.tsx:153) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Card · Card (app/admin/payments/page.tsx:158) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Accordion · {data.history?.map(({ id, createdAt, actorId, afterJson: d }) => ( &lt;div key={ (app/admin/payments/page.tsx:159) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Payment settings history and reset (app/admin/payments/page.tsx:160) | Press and ink | Quiet pulse | Ink and press | Both widths exercised |
| Checkbox · input (app/admin/payments/page.tsx:175) | Native or static | Quiet pulse | Draw check | Not verified |
| Card · Card (app/admin/payments/page.tsx:204) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Accordion · details (app/admin/payments/page.tsx:205) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Register an applicant (app/admin/payments/page.tsx:206) | Press and ink | Quiet pulse | Ink and press | Both widths exercised |
| Input · Full name (app/admin/payments/page.tsx:215) | Native or static | Quiet pulse | Label and focus signal | 390 px exercised |
| Input · Personal email (app/admin/payments/page.tsx:216) | Native or static | Quiet pulse | Label and focus signal | 390 px exercised |
| Input · Enrollment number (app/admin/payments/page.tsx:217) | Native or static | Quiet pulse | Label and focus signal | 390 px exercised |
| Input · Registration reason (app/admin/payments/page.tsx:218) | Native or static | Quiet pulse | Label and focus signal | 390 px exercised |
| Success · Unpaid new applications are paused. Renewals can continue. Paid applications sti (app/admin/payments/page.tsx:224) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Input · Name, enrollment, reference or application ID (app/admin/payments/page.tsx:230) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Dropdown · Application status (app/admin/payments/page.tsx:236) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Success · No matching applications. (app/admin/payments/page.tsx:252) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Card · {[ ...(treasurer && a.status === 'awaiting_payment' && (data.accepting // a.rene (app/admin/payments/page.tsx:254) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Button · Download receipt (components/membership.tsx:145) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Accordion · details (app/admin/payments/page.tsx:291) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · {label} (app/admin/payments/page.tsx:292) | Press and ink | Quiet pulse | Ink and press | Not verified |
| Dropdown · Payment method (components/membership.tsx:90) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · Transaction or cash receipt reference (app/admin/payments/page.tsx:308) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Valid through (India time) (app/admin/payments/page.tsx:317) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Reason (app/admin/payments/page.tsx:326) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/people

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Button · Create account (app/admin/people/page.tsx:46) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Export all members (CSV) (app/admin/people/page.tsx:47) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Manage appointments (app/admin/people/page.tsx:54) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Membership expiry (app/admin/people/page.tsx:57) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Dialog · {title} (components/operations.tsx:144) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Form · {feedback} (components/operations.tsx:145) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Button · Cancel (components/operations.tsx:159) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {confirm} (components/operations.tsx:162) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Full name (app/admin/people/account-editor.tsx:119) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Email address (app/admin/people/account-editor.tsx:128) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Enrollment number (app/admin/people/account-editor.tsx:137) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Phone (app/admin/people/account-editor.tsx:146) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Branch (app/admin/people/account-editor.tsx:158) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Year (app/admin/people/account-editor.tsx:165) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · New password (app/admin/people/account-editor.tsx:178) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Confirm password (app/admin/people/account-editor.tsx:189) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · {'Type ' + account?.email + ' to confirm'} (app/admin/people/account-editor.tsx:210) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Reason for change (app/admin/people/account-editor.tsx:220) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Search by name, enrollment or email (app/admin/people/page.tsx:80) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Status · {message} (app/admin/people/page.tsx:91) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · {(president // user?.roles.includes('vp')) && user?.id !== p.id && !p.applicant  (app/admin/people/page.tsx:99) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Button · Roles and access (app/admin/people/page.tsx:130) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Empty · No appointments (app/admin/people/person-access.tsx:80) | Native or static | Quiet pulse | Fade in | Not verified |
| Form · {kind === 'rule' ? ( &lt;> &lt;Select id="access-permission" label="Page or acti (app/admin/people/person-access.tsx:85) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Dropdown · Change (app/admin/people/person-access.tsx:116) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Dropdown · Page or action (app/admin/people/person-access.tsx:128) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Dropdown · New access (app/admin/people/person-access.tsx:139) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Dropdown · Appointment to end (app/admin/people/person-access.tsx:151) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Dropdown · Role (app/admin/people/person-access.tsx:160) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Dropdown · Committee (app/admin/people/person-access.tsx:175) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · Starts (local time) (app/admin/people/person-access.tsx:185) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Ends (local time) (app/admin/people/person-access.tsx:192) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Reason for change (app/admin/people/person-access.tsx:202) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Button · Preview change (app/admin/people/person-access.tsx:210) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Edit details (app/admin/people/page.tsx:142) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Change password (app/admin/people/page.tsx:148) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Delete account (app/admin/people/page.tsx:154) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Accordion · details (app/admin/people/page.tsx:164) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · {p.status === 'active' ? 'Suspend account' : 'Restore access'} (app/admin/people/page.tsx:165) | Press and ink | Quiet pulse | Ink and press | Not verified |
| Form · form (app/admin/people/page.tsx:168) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Input · Reason for change (app/admin/people/page.tsx:190) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Button · Confirm change (app/admin/people/page.tsx:197) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Previous (app/admin/people/page.tsx:207) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Next (app/admin/people/page.tsx:211) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · Card (app/admin/people/page.tsx:216) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Accordion · details (app/admin/people/page.tsx:217) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Emergency presidential handover (app/admin/people/page.tsx:218) | Press and ink | Quiet pulse | Ink and press | Not verified |
| Form · form (app/admin/transfer.tsx:16) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Dropdown · Incoming President (app/admin/transfer.tsx:45) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · Tenure ends (local time) (app/admin/transfer.tsx:53) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Reason (app/admin/transfer.tsx:54) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Checkbox · input (app/admin/transfer.tsx:63) | Native or static | Quiet pulse | Draw check | Not verified |
| Button · Transfer presidency (app/admin/transfer.tsx:65) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Status · {message} (app/admin/transfer.tsx:68) | Native or static | Quiet pulse | Status fade | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/settings

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Button · Preview changes (app/admin/settings/page.tsx:155) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Manage accounts (app/admin/settings/page.tsx:160) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Navigation · Settings sections (app/admin/settings/page.tsx:163) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · {s} (app/admin/settings/page.tsx:165) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · {error && &lt;Notice error>{error}&lt;/Notice>} {message && &lt;Notice>{message} (app/admin/settings/page.tsx:182) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Error · {error} (app/admin/settings/page.tsx:184) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Success · {message} (app/admin/settings/page.tsx:185) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| List · {review.descriptions.map((s, i) => ( &lt;li key={i}>{s}&lt;/li> ))} (app/admin/settings/page.tsx:190) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Button · Apply changes (app/admin/settings/page.tsx:196) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Cancel (app/admin/settings/page.tsx:199) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Reason for change (app/admin/settings/page.tsx:207) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Form · form (app/admin/settings/page.tsx:218) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Error · {stale ? 'Worker or backup overdue. ' : ''} Last check {' '} {data.lastRun ? new (app/admin/settings/page.tsx:972) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Input · Reminder days before expiry (app/admin/settings/page.tsx:240) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Input · ZIP attachment limit (MB) (app/admin/settings/page.tsx:248) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Input · Daily database backup hour (IST) (app/admin/settings/page.tsx:258) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Checkbox · month (app/admin/settings/page.tsx:269) | Native or static | Quiet pulse | Draw check | Not verified |
| Button · Preview changes (app/admin/settings/page.tsx:276) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Form · {submit} (app/admin/settings/page.tsx:280) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Checkbox · uploads (app/admin/settings/page.tsx:297) | Native or static | Quiet pulse | Draw check | Not verified |
| Checkbox · delivery (app/admin/settings/page.tsx:305) | Native or static | Quiet pulse | Draw check | Not verified |
| Input · PDF size limit in MB (app/admin/settings/page.tsx:312) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Link · Certificate tasks (app/admin/settings/page.tsx:325) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Form · {submit} (app/admin/settings/page.tsx:334) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Checkbox · photos (app/admin/settings/page.tsx:351) | Native or static | Quiet pulse | Draw check | Not verified |
| Checkbox · artwork (app/admin/settings/page.tsx:359) | Native or static | Quiet pulse | Draw check | Not verified |
| Input · Days to keep new Motion uploads (app/admin/settings/page.tsx:366) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Form · {submit} (app/admin/settings/page.tsx:384) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Checkbox · dashboard (app/admin/settings/page.tsx:400) | Native or static | Quiet pulse | Draw check | Both widths exercised |
| Checkbox · corrections (app/admin/settings/page.tsx:408) | Native or static | Quiet pulse | Draw check | Not verified |
| Form · {( [ ['guestPasses', 'Issue and accept guest passes'], ['offlineSync', 'Accept o (app/admin/settings/page.tsx:423) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Checkbox · {key} (app/admin/settings/page.tsx:454) | Native or static | Quiet pulse | Draw check | Not verified |
| Link · Event planning (app/admin/settings/page.tsx:464) | Press and ink | Quiet pulse | Focus, press and ink | 1440 px exercised |
| Link · Attendance (app/admin/settings/page.tsx:468) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Preview changes (app/admin/settings/page.tsx:473) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Form · form (app/admin/settings/page.tsx:477) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Checkbox · carry (app/admin/settings/page.tsx:488) | Native or static | Quiet pulse | Draw check | Not verified |
| Button · Preview changes (app/admin/settings/page.tsx:499) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Dropdown · Workspace (app/admin/settings/page.tsx:504) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Form · {(['fileRequired', 'guides', 'templates', 'reminders'] as const).map( (k, i) =>  (app/admin/settings/page.tsx:514) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Checkbox · {k} (app/admin/settings/page.tsx:536) | Native or static | Quiet pulse | Draw check | Not verified |
| Input · Library and comment attachment limit (MB) (app/admin/settings/page.tsx:548) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Button · Preview changes (app/admin/settings/page.tsx:558) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Form · {(['email', 'feed', 'vpPublish', 'renewals'] as const).map((key) => ( &lt;label  (app/admin/settings/page.tsx:564) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Checkbox · {key} (app/admin/settings/page.tsx:587) | Native or static | Quiet pulse | Draw check | Not verified |
| Button · Preview changes (app/admin/settings/page.tsx:602) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Form · form (app/admin/settings/page.tsx:612) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Dropdown · Payment options (app/admin/settings/page.tsx:626) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Checkbox · invites (app/admin/settings/page.tsx:637) | Native or static | Quiet pulse | Draw check | Not verified |
| Button · Preview changes (app/admin/settings/page.tsx:644) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Fees, QR and payment history (app/admin/settings/page.tsx:646) | Press and ink | Quiet pulse | Focus, press and ink | 390 px exercised |
| Dropdown · Account (app/admin/settings/page.tsx:653) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Button · End appointment (app/admin/settings/page.tsx:682) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Form · {scoped && ( &lt;Select label="Committee" id="team" name="team" required> &lt;op (app/admin/settings/page.tsx:692) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Dropdown · New appointment (app/admin/settings/page.tsx:709) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Dropdown · Committee (app/admin/settings/page.tsx:722) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · {title(d) + ' (local time)'} (app/admin/settings/page.tsx:729) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Form · {submit} (app/admin/settings/page.tsx:752) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Dropdown · Role or account (app/admin/settings/page.tsx:761) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Dropdown · Page or action (app/admin/settings/page.tsx:771) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Dropdown · Decision (app/admin/settings/page.tsx:776) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Empty · No overrides. (app/admin/settings/page.tsx:784) | Native or static | Quiet pulse | Fade in | Not verified |
| Dropdown · Workspace (app/admin/settings/page.tsx:795) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Form · {submit} (app/admin/settings/page.tsx:804) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Input · Code (app/admin/settings/page.tsx:814) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Input · Name (app/admin/settings/page.tsx:823) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Input · Description (app/admin/settings/page.tsx:824) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Button · {policy[setting].includes(team.id) ? 'Enable' : 'Disable'} (app/admin/settings/page.tsx:838) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Form · {submit} (app/admin/settings/page.tsx:858) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Input · JSON actions (app/admin/settings/page.tsx:870) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Button · Download current access records (app/admin/settings/page.tsx:890) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · Preview default settings (app/admin/settings/page.tsx:913) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Accordion · details (app/admin/settings/page.tsx:920) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · # {h.version} · {h.reason} (app/admin/settings/page.tsx:921) | Press and ink | Quiet pulse | Ink and press | Not verified |
| Button · Preview restore (app/admin/settings/page.tsx:931) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Form · form (app/admin/transfer.tsx:16) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Dropdown · Incoming President (app/admin/transfer.tsx:45) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · Tenure ends (local time) (app/admin/transfer.tsx:53) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Reason (app/admin/transfer.tsx:54) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Checkbox · input (app/admin/transfer.tsx:63) | Native or static | Quiet pulse | Draw check | Not verified |
| Button · Transfer presidency (app/admin/transfer.tsx:65) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Status · {message} (app/admin/transfer.tsx:68) | Native or static | Quiet pulse | Status fade | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/terms

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Button · Create term (app/admin/terms/page.tsx:46) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · Rollover history (app/admin/terms/page.tsx:47) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Membership (app/admin/terms/page.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Recruitment windows (app/admin/terms/page.tsx:53) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Success · {message} (app/admin/terms/page.tsx:57) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Card · {!drafts.length && &lt;p className="text-sm text-text-muted">A draft term is req (app/admin/terms/page.tsx:61) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Button · Start rollover (app/admin/terms/page.tsx:71) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Table · table (app/admin/terms/page.tsx:80) | Native or static | Quiet pulse | Row entry, removal and move | Not verified |
| Button · View snapshot (app/admin/terms/page.tsx:105) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Delete draft (app/admin/terms/page.tsx:109) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dialog · {title} (components/operations.tsx:144) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Form · {feedback} (components/operations.tsx:145) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Button · Cancel (components/operations.tsx:159) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {confirm} (components/operations.tsx:162) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Term name (app/admin/terms/page.tsx:141) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Unique term code (app/admin/terms/page.tsx:142) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Start date (app/admin/terms/page.tsx:150) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · End date (app/admin/terms/page.tsx:151) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Dialog · Annual rollover (components/rollover.tsx:56) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Button · Close (components/rollover.tsx:72) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Success · Current term · {summary.toTermCode} (components/rollover.tsx:78) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Button · View snapshot (components/rollover.tsx:85) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dropdown · Incoming term (components/rollover.tsx:92) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Checkbox · input (components/rollover.tsx:105) | Native or static | Quiet pulse | Draw check | Not verified |
| Checkbox · input (components/rollover.tsx:113) | Native or static | Quiet pulse | Draw check | Not verified |
| Form · {appointmentError && &lt;Notice error>{appointmentError}&lt;/Notice>} (components/rollover.tsx:120) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Input · User UUID (components/rollover.tsx:153) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Dropdown · Role (components/rollover.tsx:155) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · Committee code (components/rollover.tsx:160) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Error · {appointmentError} (components/rollover.tsx:162) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Button · Add appointment (components/rollover.tsx:163) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Remove (components/rollover.tsx:172) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Preview rollover (components/rollover.tsx:181) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Error · {reason} (components/rollover.tsx:385) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Error · {a.userName // a.userId} · {a.roleCode} {a.committeeCode} · {' '} {a.isValid ? ' (components/rollover.tsx:404) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Success · Saved for transfer ( {kept.length} ) · {kept.map((i) => i.title).join(', ') // ' (components/handover.tsx:56) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Error · Resolve {r.pending} pending financial requests or carry their unfinished events  (components/handover.tsx:61) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Link · Download annual CSV (components/handover.tsx:66) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Review events and download files (components/rollover.tsx:224) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Button · Edit plan (components/rollover.tsx:237) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Continue to confirmation (components/rollover.tsx:240) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Form · {preview.fromTerm && year.data && ( &lt;> &lt;YearSummary data={year.data} /> &l (components/rollover.tsx:262) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Dropdown · Presidency (components/rollover.tsx:304) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Checkbox · archived (components/rollover.tsx:324) | Native or static | Quiet pulse | Draw check | Not verified |
| Input · Transition notes (components/rollover.tsx:331) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Current password (components/rollover.tsx:338) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Confirmation code (components/rollover.tsx:346) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Button · Back to review (components/rollover.tsx:356) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Execute rollover (components/rollover.tsx:365) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dialog · {archive ? 'Term snapshot' : 'Rollover history'} (app/admin/terms/page.tsx:181) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Button · Close (app/admin/terms/page.tsx:193) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| List · {data.rosterSnapshot.map((r, i) => ( &lt;li key={i} className="py-3"> {r.memberN (app/admin/terms/page.tsx:254) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Empty · No previous rollovers (app/admin/terms/page.tsx:212) | Native or static | Quiet pulse | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Quiet pulse | Status fade | Not verified |
| List · {data.data.map((h) => ( &lt;li key={h.id} className="space-y-2 py-4"> &lt;h3 cla (app/admin/terms/page.tsx:214) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /admin/venues

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Button · Venue catalog (app/admin/venues/page.tsx:50) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · Schedule (app/admin/venues/page.tsx:57) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · Add venue (app/admin/venues/page.tsx:65) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · Refresh (app/admin/venues/page.tsx:68) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Success · {message} (app/admin/venues/page.tsx:72) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Card · {action.feedback} {checked && ( &lt;Notice error={!available}> {checked.result.m (app/admin/venues/page.tsx:286) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Form · form (app/admin/venues/page.tsx:288) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Dropdown · Venue (app/admin/venues/page.tsx:310) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Input · Starts (local time) (app/admin/venues/page.tsx:322) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Input · Ends (local time) (app/admin/venues/page.tsx:330) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Button · Check availability (app/admin/venues/page.tsx:338) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Error · {checked.result.message} {conflict && ( &lt;p> {conflict.title} · {formatEventDa (app/admin/venues/page.tsx:345) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Success · {saved} (app/admin/venues/page.tsx:354) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Card · {booking.feedback} (app/admin/venues/page.tsx:357) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Form · form (app/admin/venues/page.tsx:362) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Input · Event title (app/admin/venues/page.tsx:385) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · URL slug (app/admin/venues/page.tsx:400) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Dropdown · Category (app/admin/venues/page.tsx:410) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Input · {'Capacity (up to ' + venue.capacity + ')'} (app/admin/venues/page.tsx:419) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Event overview (app/admin/venues/page.tsx:430) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Button · Reserve venue (app/admin/venues/page.tsx:438) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Search by venue, building or room (app/admin/venues/page.tsx:80) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Dropdown · Building (app/admin/venues/page.tsx:87) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Empty · No matching venues (app/admin/venues/page.tsx:99) | Native or static | Quiet pulse | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · {v.description && &lt;p className="text-sm text-text-muted">{v.description}&lt;/ (app/admin/venues/page.tsx:102) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Button · Check schedule (app/admin/venues/page.tsx:119) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Edit venue (app/admin/venues/page.tsx:120) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Map (app/admin/venues/page.tsx:124) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Dialog · {title} (components/operations.tsx:144) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Form · {feedback} (components/operations.tsx:145) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Button · Cancel (components/operations.tsx:159) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {confirm} (components/operations.tsx:162) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Venue name (app/admin/venues/page.tsx:187) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Building (app/admin/venues/page.tsx:188) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Room number (app/admin/venues/page.tsx:195) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Seats (app/admin/venues/page.tsx:202) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Description (app/admin/venues/page.tsx:211) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Checkbox · capability (app/admin/venues/page.tsx:223) | Native or static | Quiet pulse | Draw check | Not verified |
| Input · Map link (app/admin/venues/page.tsx:234) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Contact (app/admin/venues/page.tsx:243) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Input · Administrative notes (app/admin/venues/page.tsx:250) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Checkbox · is_available (app/admin/venues/page.tsx:258) | Native or static | Quiet pulse | Draw check | Not verified |
| Checkbox · is_active (app/admin/venues/page.tsx:262) | Native or static | Quiet pulse | Draw check | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /dashboard

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Quiet pulse | Pause and resume | Pause and resume measured |
| Card · {data.recovery && ( &lt;div className="space-y-2 rounded-md bg-surface-raised p- (components/membership.tsx:166) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Download achievements and certificates (ZIP) (components/membership.tsx:181) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Error · Your archive is currently unavailable. (components/membership.tsx:189) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Accordion · details (components/membership.tsx:197) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · {applicant ? 'Choose a membership plan' : 'Renew membership'} (components/membership.tsx:198) | Press and ink | Quiet pulse | Ink and press | Not verified |
| Form · {children} {error && &lt;Notice error>{error}&lt;/Notice>} (components/membership.tsx:62) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Error · {error} (components/membership.tsx:80) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Button · {label} (components/membership.tsx:81) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Enrollment number (components/membership.tsx:214) | Native or static | Quiet pulse | Label and focus signal | Not verified |
| Dropdown · Membership duration and fee (components/membership.tsx:222) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Dropdown · Payment method (components/membership.tsx:90) | Native or static | Quiet pulse | Focus signal, native options | Not verified |
| Success · {applicant ? 'Applications are closed.' : 'Contact leadership for renewal fees.' (components/membership.tsx:237) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Button · Download receipt (components/membership.tsx:145) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Fees and refunds (components/membership.tsx:246) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Success · Payment confirmed. The President or Vice President reviews your application next (components/membership.tsx:249) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Success · Processing paused. Do not pay. Contact the Treasurer if you already paid. (components/membership.tsx:261) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Success · The Treasurer owes you a full refund of {money(a.paise)} . (components/membership.tsx:279) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Button · Refresh status (components/membership.tsx:285) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · Card (app/dashboard/page.tsx:31) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Account security (app/dashboard/page.tsx:38) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Install CSI GCET (components/personal-home.tsx:434) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Accordion · details (components/personal-home.tsx:444) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Install CSI GCET (components/personal-home.tsx:445) | Press and ink | Quiet pulse | Ink and press | Both widths exercised |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Loading · Checking session (components/member/member-page.tsx:28) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Quiet pulse | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Loading · {'Loading ' + title} (components/member/member-page.tsx:64) | Native or static | Shimmer | Loading cue | Not verified |
| Error · RetryPanel (components/member/member-page.tsx:65) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Error · Notice (components/ui/feedback.tsx:25) | Native or static | Quiet pulse | Alert reveal | Not verified |
| Button · Retry (components/ui/feedback.tsx:27) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Empty · Sign in to see your records (components/member/member-page.tsx:32) | Native or static | Quiet pulse | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Quiet pulse | Status fade | Not verified |
| Link · Sign in (components/member/member-page.tsx:33) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Card · {status === 'active' && user?.permissions.includes(PermissionCode.SELF_IDCARD) ? (app/dashboard/page.tsx:65) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Show member ID (app/dashboard/page.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Verify email (app/dashboard/page.tsx:84) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Card · Card (components/personal-home.tsx:169) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Review payments (components/personal-home.tsx:194) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Certificate tasks (components/personal-home.tsx:201) | Press and ink | Quiet pulse | Focus, press and ink | 1440 px exercised |
| Card · {data.awards.map((a) => ( &lt;a className="block break-words text-primary underl (components/personal-home.tsx:204) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · {a.event.title} · Download PDF (components/personal-home.tsx:207) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Verify a signed PDF (components/personal-home.tsx:215) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Card · {data.achievements.length ? ( &lt;> &lt;p className="text-sm text-text-muted"> E (components/personal-home.tsx:221) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| List · Verified events (components/personal-home.tsx:234) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| List · {event.skills.map((skill) => ( &lt;li className="max-w-full rounded-lg bg-surfac (components/personal-home.tsx:245) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Success · {n.message} (components/personal-home.tsx:267) | Native or static | Quiet pulse | Confirmation fade | Not verified |
| Card · {!!data.reviews?.length && ( &lt;section className="space-y-3"> &lt;h3 className (components/personal-home.tsx:270) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · {t.committee.name} · {t.title} (components/personal-home.tsx:276) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · {'/workspaces/' + encodeURIComponent(t.committee.code)} (components/personal-home.tsx:288) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Empty · No open assignments. (components/personal-home.tsx:302) | Native or static | Quiet pulse | Fade in | Not verified |
| Card · {notice} {!data.feed && !inbox ? ( &lt;Button variant="secondary" onClick={() => (components/personal-home.tsx:307) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Notification preferences (components/personal-home.tsx:310) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Open announcements inbox (components/personal-home.tsx:316) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Empty · No current announcements. (components/personal-home.tsx:330) | Native or static | Quiet pulse | Fade in | Not verified |
| Accordion · {data.managed.map((a) => ( &lt;div className="flex flex-wrap items-center justif (components/personal-home.tsx:333) | Native or static | Quiet pulse | Expand and collapse | Not verified |
| Toggle · Manage announcements (components/personal-home.tsx:334) | Press and ink | Quiet pulse | Ink and press | Both widths exercised |
| Form · form (components/personal-home.tsx:335) | Native or static | Quiet pulse | Focus and feedback | Not verified |
| Dropdown · Audience (components/personal-home.tsx:350) | Native or static | Quiet pulse | Focus signal, native options | Both widths exercised |
| Input · Title (components/personal-home.tsx:360) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Input · Message (components/personal-home.tsx:368) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Input · Expires at (local time) (components/personal-home.tsx:376) | Native or static | Quiet pulse | Label and focus signal | Both widths exercised |
| Button · Publish announcement (components/personal-home.tsx:387) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · Withdraw (components/personal-home.tsx:396) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Account security (app/dashboard/page.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Empty · No upcoming registrations (app/dashboard/page.tsx:107) | Native or static | Quiet pulse | Fade in | Not verified |
| Card · Card (app/dashboard/page.tsx:112) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| Link · Event details (app/dashboard/page.tsx:120) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Add to calendar (app/dashboard/page.tsx:123) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Card · Card (app/dashboard/page.tsx:135) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| List · {past.map((item) => ( &lt;li key={item.registration_id} className="flex flex-wra (app/dashboard/page.tsx:136) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {item.title} (app/dashboard/page.tsx:143) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Empty · No past events yet (app/dashboard/page.tsx:154) | Native or static | Quiet pulse | Fade in | Not verified |
| Card · Card (app/dashboard/page.tsx:160) | Section reveal | Quiet pulse | Reveal, elevation and press if actionable | Not verified |
| List · {activity.map((item) => ( &lt;li key={item.id} className="space-y-1 border-l-2 b (app/dashboard/page.tsx:161) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Empty · No recent activity (app/dashboard/page.tsx:177) | Native or static | Quiet pulse | Fade in | Not verified |
| Link · View activity and certificates (app/dashboard/page.tsx:179) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Quiet pulse | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Quiet pulse | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Quiet pulse | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Quiet pulse | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Quiet pulse | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Quiet pulse | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Quiet pulse | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Quiet pulse | Focus, press and ink | Not verified |

## /documents

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Drifting motif | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Drifting motif | Alert reveal | Not verified |
| Input · Search event, file title or type (app/documents/page.tsx:42) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Button · Refresh (app/documents/page.tsx:48) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Empty · No matching files shared with you. (app/documents/page.tsx:53) | Native or static | Drifting motif | Fade in | Not verified |
| Card · {i.file.expiresAt && ( &lt;p className="font-semibold"> Download before {new Dat (app/documents/page.tsx:56) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · Download {i.file.name} (app/documents/page.tsx:70) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Drifting motif | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /events

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Loading · Loading events (app/events/calendar.tsx:17) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Drifting motif | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Tab · Upcoming (components/events/event-filters.tsx:39) | Native or static | Drifting motif | Slide selection | Both widths exercised |
| Tab · Past (components/events/event-filters.tsx:51) | Native or static | Drifting motif | Slide selection | Both widths exercised |
| Tab · All events (components/events/event-filters.tsx:63) | Native or static | Drifting motif | Slide selection | Both widths exercised |
| Input · Search event titles and descriptions (components/events/event-filters.tsx:81) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Link · Subscribe to iCalendar Feed (RFC 5545) (components/events/event-filters.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | 390 px exercised |
| Tab · {cat.label} (components/events/event-filters.tsx:110) | Native or static | Drifting motif | Slide selection | Not verified |
| Error · RetryPanel (app/events/calendar.tsx:94) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · Notice (components/ui/feedback.tsx:25) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Retry (components/ui/feedback.tsx:27) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Loading · Loading events (app/events/calendar.tsx:96) | Native or static | Shimmer | Loading cue | Not verified |
| Status · Showing {events.length} {events.length === 1 ? 'event' : 'events'} (app/events/calendar.tsx:99) | Native or static | Drifting motif | Status fade | Not verified |
| Card · Card (components/ui/event-card.tsx:22) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · {`${action} — ${event.title}`} (components/ui/event-card.tsx:48) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · {`Add to calendar — ${event.title}`} (components/ui/event-card.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Pagination (components/ui/data-view.tsx:20) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Previous (components/ui/data-view.tsx:21) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Next (components/ui/data-view.tsx:27) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Empty · No events found (app/events/calendar.tsx:108) | Native or static | Drifting motif | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Drifting motif | Status fade | Not verified |
| Button · Clear all filters (app/events/calendar.tsx:110) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /events/[slug]

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Status · div (app/events/[slug]/detail.tsx:170) | Native or static | Drifting motif | Status fade | Not verified |
| Loading · Loading event details... (app/events/[slug]/detail.tsx:172) | Native or static | Shimmer | Loading cue | Not verified |
| Error · {missing ? 'Event not found' : 'Event unavailable'} (app/events/[slug]/detail.tsx:180) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · {missing ? 'Check the link or look for another event.' : 'We couldn’t load the e (app/events/[slug]/detail.tsx:183) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Try again (app/events/[slug]/detail.tsx:189) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Back to calendar (app/events/[slug]/detail.tsx:190) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Breadcrumb (app/events/[slug]/detail.tsx:204) | Native or static | Drifting motif | Move selection, press | Not verified |
| Link · Events (app/events/[slug]/detail.tsx:205) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Add to Calendar (.ics) (app/events/[slug]/detail.tsx:235) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · View Campus Map &rarr; (app/events/[slug]/detail.tsx:267) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Success · {actionSuccess} (app/events/[slug]/detail.tsx:330) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Error · {actionError} (app/events/[slug]/detail.tsx:331) | Native or static | Drifting motif | Alert reveal | Not verified |
| Loading · Checking registration… (app/events/[slug]/detail.tsx:334) | Native or static | Shimmer | Loading cue | Not verified |
| Link · Register with organizer ↗ (app/events/[slug]/detail.tsx:349) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · Reopen your pass email to reload the QR. (app/events/[slug]/guest-pass.tsx:28) | Native or static | Drifting motif | Alert reveal | Not verified |
| Accordion · details (app/events/[slug]/guest-pass.tsx:39) | Native or static | Drifting motif | Expand and collapse | Not verified |
| Toggle · Get a guest attendance pass (app/events/[slug]/guest-pass.tsx:40) | Press and ink | Drifting motif | Ink and press | Not verified |
| Form · {feedback} (app/events/[slug]/guest-pass.tsx:41) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Full name (app/events/[slug]/guest-pass.tsx:60) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Email for pass delivery (app/events/[slug]/guest-pass.tsx:68) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · College (app/events/[slug]/guest-pass.tsx:69) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Phone (app/events/[slug]/guest-pass.tsx:77) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Checkbox · input (app/events/[slug]/guest-pass.tsx:87) | Native or static | Drifting motif | Draw check | Not verified |
| Button · Email my pass (app/events/[slug]/guest-pass.tsx:90) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Success · Member registration is available after membership approval. (app/events/[slug]/detail.tsx:361) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Success · Registration Confirmed (app/events/[slug]/detail.tsx:366) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Success · You are confirmed to attend as a member of CSI GCET. Present your membership QR  (app/events/[slug]/detail.tsx:370) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Button · {isSubmitting ? 'Processing...' : 'Cancel Registration'} (app/events/[slug]/detail.tsx:374) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {isSubmitting ? 'Processing...' : 'Cancel Waitlist Position'} (app/events/[slug]/detail.tsx:393) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {isSubmitting ? ( &lt;> &lt;Loader2 className="h-4 w-4 animate-spin" aria-hidden (app/events/[slug]/detail.tsx:411) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Sign in as a member (app/events/[slug]/detail.tsx:435) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Form · form (app/events/[slug]/detail.tsx:438) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Full name (app/events/[slug]/detail.tsx:443) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Email (app/events/[slug]/detail.tsx:454) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · College (app/events/[slug]/detail.tsx:464) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Phone (app/events/[slug]/detail.tsx:475) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Checkbox · guest-consent (app/events/[slug]/detail.tsx:490) | Native or static | Drifting motif | Draw check | Not verified |
| Link · Privacy Policy (app/events/[slug]/detail.tsx:504) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Button · {event.is_full ? 'Join Guest Waitlist' : 'Register as Guest'} (app/events/[slug]/detail.tsx:511) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /forgot-password

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · / (components/auth/auth-layout.tsx:29) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · / (components/auth/auth-layout.tsx:42) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Account navigation (components/auth/auth-layout.tsx:92) | Native or static | Drifting motif | Move selection, press | Not verified |
| Link · / (components/auth/auth-layout.tsx:93) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · div (app/(auth)/forgot-password/page.tsx:55) | Native or static | Drifting motif | Alert reveal | Not verified |
| Status · div (app/(auth)/forgot-password/page.tsx:65) | Native or static | Drifting motif | Status fade | Not verified |
| Button · Try again (app/(auth)/forgot-password/page.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Back to sign in (app/(auth)/forgot-password/page.tsx:83) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Form · form (app/(auth)/forgot-password/page.tsx:92) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Primary email (app/(auth)/forgot-password/page.tsx:93) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Checkbox · input (app/(auth)/forgot-password/page.tsx:106) | Native or static | Drifting motif | Draw check | Not verified |
| Button · Send reset link (app/(auth)/forgot-password/page.tsx:113) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Back to sign in (app/(auth)/forgot-password/page.tsx:121) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /health

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Drifting motif | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Drifting motif | Alert reveal | Not verified |
| Card · {probe.error ? &lt;Notice error>Probe unavailable&lt;/Notice> : probe.feedback}  (app/health/page.tsx:28) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Error · Probe unavailable (app/health/page.tsx:30) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Refresh checks (app/health/page.tsx:43) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Drifting motif | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /id-card

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Loading · Checking session (components/member/member-page.tsx:28) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Drifting motif | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Loading · {'Loading ' + title} (components/member/member-page.tsx:64) | Native or static | Shimmer | Loading cue | Not verified |
| Error · RetryPanel (components/member/member-page.tsx:65) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · Notice (components/ui/feedback.tsx:25) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Retry (components/ui/feedback.tsx:27) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Empty · Sign in to see your records (components/member/member-page.tsx:32) | Native or static | Drifting motif | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Drifting motif | Status fade | Not verified |
| Link · Sign in (components/member/member-page.tsx:33) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Error · Membership {status} . Contact the branch to review your eligibility before check (app/id-card/page.tsx:58) | Native or static | Drifting motif | Alert reveal | Not verified |
| Card · {now &lt; refreshAt && ( &lt;Image unoptimized src={qr} alt="Rotating membership (app/id-card/page.tsx:63) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Button · Refresh code (app/id-card/page.tsx:90) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Drifting motif | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /login

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · / (components/auth/auth-layout.tsx:29) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · / (components/auth/auth-layout.tsx:42) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Account navigation (components/auth/auth-layout.tsx:92) | Native or static | Drifting motif | Move selection, press | Not verified |
| Link · / (components/auth/auth-layout.tsx:93) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · {errorMsg} {pendingVerification && ( &lt;Link href="/verify-email" className="bl (app/(auth)/login/page.tsx:129) | Native or static | Drifting motif | Alert reveal | Not verified |
| Link · Request another verification link (app/(auth)/login/page.tsx:132) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Form · {step === 'password' ? ( &lt;> &lt;AuthInput id="email" name="email" type="email (app/(auth)/login/page.tsx:139) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Email (app/(auth)/login/page.tsx:142) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Password (app/(auth)/login/page.tsx:154) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Input (components/auth/password-input.tsx:12) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Button · {`${visible ? 'Hide' : 'Show'} ${String(props.label).toLowerCase()}`} (components/auth/password-input.tsx:16) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Forgot password? (app/(auth)/login/page.tsx:164) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Input · Email setup code (app/(auth)/login/page.tsx:179) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Authenticator code (app/(auth)/login/page.tsx:201) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Button · Start over (app/(auth)/login/page.tsx:214) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {step === 'setup' ? 'Continue' : 'Sign in'} (app/(auth)/login/page.tsx:231) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Create an account (app/(auth)/login/page.tsx:239) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /passport

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Loading · Checking session (components/member/member-page.tsx:28) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Drifting motif | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Loading · {'Loading ' + title} (components/member/member-page.tsx:64) | Native or static | Shimmer | Loading cue | Not verified |
| Error · RetryPanel (components/member/member-page.tsx:65) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · Notice (components/ui/feedback.tsx:25) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Retry (components/ui/feedback.tsx:27) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Empty · Sign in to see your records (components/member/member-page.tsx:32) | Native or static | Drifting motif | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Drifting motif | Status fade | Not verified |
| Link · Sign in (components/member/member-page.tsx:33) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Card · {latest && ( &lt;p className="text-sm text-text-muted"> {latest.passportNumber}  (app/passport/page.tsx:68) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Button · Generate new PDF (app/passport/page.tsx:76) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Button · Download latest PDF (app/passport/page.tsx:84) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Verify a document (app/passport/page.tsx:97) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Dropdown · Filter activities (app/passport/page.tsx:110) | Native or static | Drifting motif | Focus signal, native options | Both widths exercised |
| Empty · No activities yet (app/passport/page.tsx:124) | Native or static | Drifting motif | Fade in | Not verified |
| Link · Browse events (app/passport/page.tsx:125) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Card · {a.type === 'certificate' && (a.certificateFileAvailable && a.id.startsWith('cer (app/passport/page.tsx:132) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Button · Download certificate (app/passport/page.tsx:143) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Error · PDF unavailable (app/passport/page.tsx:152) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · {error} (app/passport/page.tsx:160) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Share {shareFile.name} (app/passport/page.tsx:165) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Drifting motif | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /privacy

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Return to Branch Homepage (app/privacy/page.tsx:41) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /register

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| List · ul (app/(auth)/register/page.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · / (components/auth/auth-layout.tsx:29) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · / (components/auth/auth-layout.tsx:42) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Account navigation (components/auth/auth-layout.tsx:92) | Native or static | Drifting motif | Move selection, press | Not verified |
| Link · / (components/auth/auth-layout.tsx:93) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Status · div (app/(auth)/register/page.tsx:104) | Native or static | Drifting motif | Status fade | Not verified |
| Link · Request another verification link (app/(auth)/register/page.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Back to sign in (app/(auth)/register/page.tsx:120) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · {errorMsg && &lt;Notice error>{errorMsg}&lt;/Notice>} (app/(auth)/register/page.tsx:139) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · {errorMsg} (app/(auth)/register/page.tsx:149) | Native or static | Drifting motif | Alert reveal | Not verified |
| Form · {/* Name */} {/* Email + Enrollment */} {/* Phone */} {/* Passwords + Inline Liv (app/(auth)/register/page.tsx:151) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Full name (app/(auth)/register/page.tsx:153) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Email (app/(auth)/register/page.tsx:168) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Enrollment no. (app/(auth)/register/page.tsx:181) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Phone number (app/(auth)/register/page.tsx:196) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Password (app/(auth)/register/page.tsx:212) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Input · Input (components/auth/password-input.tsx:12) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Button · {`${visible ? 'Hide' : 'Show'} ${String(props.label).toLowerCase()}`} (components/auth/password-input.tsx:16) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Confirm password (app/(auth)/register/page.tsx:228) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| List · {rules.map((rule) => ( &lt;li key={rule.label} className={`flex items-center gap (components/auth/password-checklist.tsx:32) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · privacy policy (app/(auth)/register/page.tsx:249) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Link · terms of use (app/(auth)/register/page.tsx:250) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Button · Create account (app/(auth)/register/page.tsx:253) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Sign in (app/(auth)/register/page.tsx:266) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /reset-password

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · / (components/auth/auth-layout.tsx:29) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · / (components/auth/auth-layout.tsx:42) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Account navigation (components/auth/auth-layout.tsx:92) | Native or static | Drifting motif | Move selection, press | Not verified |
| Link · / (components/auth/auth-layout.tsx:93) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · div (app/(auth)/reset-password/page.tsx:97) | Native or static | Drifting motif | Alert reveal | Not verified |
| Link · Request a new reset link (app/(auth)/reset-password/page.tsx:107) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Status · div (app/(auth)/reset-password/page.tsx:116) | Native or static | Drifting motif | Status fade | Not verified |
| Link · Back to sign in (app/(auth)/reset-password/page.tsx:126) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Form · form (app/(auth)/reset-password/page.tsx:135) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · New password (app/(auth)/reset-password/page.tsx:136) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Input (components/auth/password-input.tsx:12) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Button · {`${visible ? 'Hide' : 'Show'} ${String(props.label).toLowerCase()}`} (components/auth/password-input.tsx:16) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Confirm password (app/(auth)/reset-password/page.tsx:151) | Native or static | Drifting motif | Label and focus signal | Not verified |
| List · {rules.map((rule) => ( &lt;li key={rule.label} className={`flex items-center gap (components/auth/password-checklist.tsx:32) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Button · Update password (app/(auth)/reset-password/page.tsx:168) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Back to sign in (app/(auth)/reset-password/page.tsx:181) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /scanner

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Loading · Checking permissions… (app/scanner/page.tsx:36) | Native or static | Shimmer | Loading cue | Not verified |
| Link · Sign in (app/scanner/page.tsx:38) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Error · You need attendance permission to use this scanner. (app/scanner/page.tsx:40) | Native or static | Drifting motif | Alert reveal | Not verified |
| Status · {online ? 'Online' : 'Offline'} · {pending} pending (app/scanner/page.tsx:238) | Native or static | Drifting motif | Status fade | Not verified |
| Link · Manage sessions (app/scanner/page.tsx:242) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Success · Scans are saved locally until you reconnect. QR passes may expire before sync. U (app/scanner/page.tsx:248) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Error · RetryPanel (app/scanner/page.tsx:254) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · Notice (components/ui/feedback.tsx:25) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Retry (components/ui/feedback.tsx:27) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Loading · Loading open sessions… (app/scanner/page.tsx:259) | Native or static | Shimmer | Loading cue | Not verified |
| Empty · No open sessions (app/scanner/page.tsx:261) | Native or static | Drifting motif | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Drifting motif | Status fade | Not verified |
| Button · Refresh sessions (app/scanner/page.tsx:262) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Dropdown · Open session (app/scanner/page.tsx:265) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Card · {qr && ( &lt;> {camera && ( &lt;QrCamera key={session} onScan={(token) => { setC (app/scanner/page.tsx:284) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Dropdown · Check-in method (app/scanner/page.tsx:285) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Button · {camera ? 'Stop camera' : 'Start camera'} (app/scanner/page.tsx:315) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Form · {!qr && ( &lt;Input id="member" name="member" label="Member UUID" required patte (app/scanner/page.tsx:332) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Member UUID (app/scanner/page.tsx:349) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Reason for manual check-in (app/scanner/page.tsx:359) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · {qr ? 'Handheld scanner input' : 'Six-digit code'} (app/scanner/page.tsx:368) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Button · Check in (app/scanner/page.tsx:380) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Error · {feedback.message} (app/scanner/page.tsx:391) | Native or static | Drifting motif | Alert reveal | Not verified |
| Card · {storageError && ( &lt;Notice error>Device storage unavailable. Offline check-in (app/scanner/page.tsx:395) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Error · Device storage unavailable. Offline check-in cannot be saved. (app/scanner/page.tsx:398) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · {syncInfo.message} (app/scanner/page.tsx:400) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Sync now (app/scanner/page.tsx:402) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Clear synced (app/scanner/page.tsx:410) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Accordion · details (app/scanner/page.tsx:424) | Native or static | Drifting motif | Expand and collapse | Not verified |
| Toggle · Review {queue.length} records (app/scanner/page.tsx:425) | Press and ink | Drifting motif | Ink and press | Not verified |
| List · {queue.map((item) => ( &lt;li key={item.client_uuid} className="space-y-1 py-3 t (app/scanner/page.tsx:426) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Drifting motif | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /team

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Card · {['core', 'subcore', 'finance'].map((role) => { const names = roster .filter((a) (components/landing/committee-grid.tsx:91) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Card · Card (app/team/page.tsx:89) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /terms

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · Data Protection &amp; Privacy Policy (app/terms/page.tsx:72) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Return to Branch Homepage (app/terms/page.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /verify

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /verify-email

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · / (components/auth/auth-layout.tsx:29) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · / (components/auth/auth-layout.tsx:42) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Account navigation (components/auth/auth-layout.tsx:92) | Native or static | Drifting motif | Move selection, press | Not verified |
| Link · / (components/auth/auth-layout.tsx:93) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Status · div (app/(auth)/verify-email/page.tsx:136) | Native or static | Drifting motif | Status fade | Not verified |
| Status · div (app/(auth)/verify-email/page.tsx:148) | Native or static | Drifting motif | Status fade | Not verified |
| Link · Back to sign in (app/(auth)/verify-email/page.tsx:159) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Error · {errorMsg && &lt;Notice error>{errorMsg}&lt;/Notice>} (app/(auth)/verify-email/page.tsx:167) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · {errorMsg} (app/(auth)/verify-email/page.tsx:168) | Native or static | Drifting motif | Alert reveal | Not verified |
| Status · If verification is pending, check your inbox for a new link. (app/(auth)/verify-email/page.tsx:36) | Native or static | Drifting motif | Status fade | Not verified |
| Form · {error && &lt;Notice error>{error}&lt;/Notice>} (app/(auth)/verify-email/page.tsx:38) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Email (app/(auth)/verify-email/page.tsx:39) | Native or static | Drifting motif | Label and focus signal | Both widths exercised |
| Error · {error} (app/(auth)/verify-email/page.tsx:49) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Resend verification link (app/(auth)/verify-email/page.tsx:50) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Back to sign in (app/(auth)/verify-email/page.tsx:173) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /verify/[code]

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · {problems.invalid} (components/verification-result.tsx:117) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · RetryPanel (components/verification-result.tsx:119) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · Notice (components/ui/feedback.tsx:25) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Retry (components/ui/feedback.tsx:27) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Error · {result.status === 'revoked' && 'credentialType' in result && result.message ? r (components/verification-result.tsx:37) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · Authenticity could not be confirmed. (components/verification-result.tsx:46) | Native or static | Drifting motif | Alert reveal | Not verified |
| Card · {'credentialType' in result && result.message && ( &lt;p className="text-sm text (components/verification-result.tsx:68) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Success · {'credentialType' in result ? 'Activity passport verified' : 'Certificate verifi (components/verification-result.tsx:69) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Loading · Checking document… (components/verification-result.tsx:129) | Native or static | Shimmer | Loading cue | Not verified |
| Link · Check another code (components/verification-result.tsx:131) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /verify/passport/[code]

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · {problems.invalid} (components/verification-result.tsx:117) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · RetryPanel (components/verification-result.tsx:119) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · Notice (components/ui/feedback.tsx:25) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Retry (components/ui/feedback.tsx:27) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Error · {result.status === 'revoked' && 'credentialType' in result && result.message ? r (components/verification-result.tsx:37) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · Authenticity could not be confirmed. (components/verification-result.tsx:46) | Native or static | Drifting motif | Alert reveal | Not verified |
| Card · {'credentialType' in result && result.message && ( &lt;p className="text-sm text (components/verification-result.tsx:68) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Success · {'credentialType' in result ? 'Activity passport verified' : 'Certificate verifi (components/verification-result.tsx:69) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Loading · Checking document… (components/verification-result.tsx:129) | Native or static | Shimmer | Loading cue | Not verified |
| Link · Check another code (components/verification-result.tsx:131) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | 1440 px exercised |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /workspaces

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Drifting motif | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Drifting motif | Alert reveal | Not verified |
| Status · Opening {single.name} … (app/workspaces/page.tsx:28) | Native or static | Drifting motif | Status fade | Not verified |
| Empty · No active workspaces (app/workspaces/page.tsx:31) | Native or static | Drifting motif | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Drifting motif | Status fade | Not verified |
| Card · Card (app/workspaces/page.tsx:38) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · Open {ws.name} (app/workspaces/page.tsx:53) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 1440 px exercised |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Drifting motif | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## /workspaces/[code]

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Link · {actionHref} (components/ui/section-header.tsx:49) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Loading · Checking access (components/operations.tsx:38) | Native or static | Shimmer | Loading cue | Not verified |
| Status · {Array.from({ length: count }, (_, index) => ( &lt;Card key={index} className="s (components/ui/feedback.tsx:50) | Native or static | Drifting motif | Status fade | Not verified |
| Card · Card (components/ui/feedback.tsx:53) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · Sign in to continue (components/operations.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Error · You do not have access to this page. (components/operations.tsx:42) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · Workspace not found. (app/workspaces/[code]/page.tsx:54) | Native or static | Drifting motif | Alert reveal | Not verified |
| Error · {error.message} (app/workspaces/[code]/page.tsx:55) | Native or static | Drifting motif | Alert reveal | Not verified |
| Card · {access.termEnd && &lt;p>Term ends {memberDate(access.termEnd)}&lt;/p>} {directo (app/workspaces/[code]/page.tsx:75) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Dropdown · Switch committee (app/workspaces/[code]/page.tsx:80) | Native or static | Drifting motif | Focus signal, native options | Both widths exercised |
| Navigation · Workspace sections (app/workspaces/[code]/page.tsx:94) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · {name} (app/workspaces/[code]/page.tsx:104) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · {feedback} {data && !data.tasks.length && &lt;p>No tasks yet.&lt;/p>} {data?.tas (app/workspaces/[code]/page.tsx:253) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Empty · No tasks yet. (app/workspaces/[code]/page.tsx:256) | Native or static | Drifting motif | Fade in | Not verified |
| Button · View all tasks (app/workspaces/[code]/page.tsx:262) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · {activeSessions.length ? ( activeSessions.map((s) => ( &lt;p key={s.id}> {s.even (app/workspaces/[code]/page.tsx:126) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Empty · No open sessions. (app/workspaces/[code]/page.tsx:135) | Native or static | Drifting motif | Fade in | Not verified |
| Card · {recentEvents.length ? ( recentEvents.slice(0, 8).map((e) => ( &lt;p key={e.id}> (app/workspaces/[code]/page.tsx:138) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · {e.title} (app/workspaces/[code]/page.tsx:146) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Empty · No recent events. (app/workspaces/[code]/page.tsx:154) | Native or static | Drifting motif | Fade in | Not verified |
| Card · {recentEvents.length ? ( recentEvents.map((e) => ( &lt;p key={e.id} className="p (app/workspaces/[code]/page.tsx:161) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · {e.title} (app/workspaces/[code]/page.tsx:169) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Empty · No recent events. (app/workspaces/[code]/page.tsx:177) | Native or static | Drifting motif | Fade in | Not verified |
| Input · {'Search ' + kind + 's'} (components/workspace/library.tsx:246) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Dropdown · Section (components/workspace/library.tsx:252) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Button · New {kind} (components/workspace/library.tsx:264) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · Card (components/workspace/library.tsx:284) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Form · {kind === 'submission' && ( &lt;> {!base && types[code] && ( &lt;> &lt;Select id (components/workspace/library.tsx:285) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Title (components/workspace/library.tsx:312) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Dropdown · Save in (components/workspace/library.tsx:321) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Dropdown · Deliverable (components/workspace/library.tsx:335) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Dropdown · Event (components/workspace/library.tsx:343) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Dropdown · Official assignment (components/workspace/library.tsx:364) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Input · Markdown (components/workspace/library.tsx:383) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · {'Attachment up to ' + r.rule.maxMB + ' MB'} (components/workspace/library.tsx:393) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Checkbox · remove (components/workspace/library.tsx:425) | Native or static | Drifting motif | Draw check | Not verified |
| Link · Download {file.name} (components/workspace/library.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Button · Save draft (components/workspace/library.tsx:437) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Cancel (components/workspace/library.tsx:440) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Empty · No matching {kind} s. (components/workspace/library.tsx:447) | Native or static | Drifting motif | Fade in | Not verified |
| Card · {v.eventId && ( &lt;p> {data.events?.find((e) => e.id === v.eventId)?.title} · { (components/workspace/library.tsx:459) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Button · {v.mentorAccess ? 'Remove Mentor access' : 'Allow Mentors to download'} (components/workspace/library.tsx:471) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {live ? 'Remove public artwork' : 'Publish on event page'} (components/workspace/library.tsx:483) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Link · Download Markdown (components/workspace/library.tsx:492) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Button · Revise (components/workspace/library.tsx:506) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Submit for review (components/workspace/library.tsx:520) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {review === 'endorse' ? 'Send to leadership' : 'Approve and publish'} (components/workspace/library.tsx:526) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Form · form (components/workspace/library.tsx:529) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Revision request (components/workspace/library.tsx:536) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Button · Return for revision (components/workspace/library.tsx:543) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Withdraw (components/workspace/library.tsx:550) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Retire (components/workspace/library.tsx:555) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Restore as draft (components/workspace/library.tsx:562) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · All tasks (components/workspace/tasks.tsx:75) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · My tasks (components/workspace/tasks.tsx:84) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Card · {!open.length && &lt;p>No open tasks.&lt;/p>} {Array.from(owners, ([id, name]) = (components/workspace/tasks.tsx:95) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Empty · No open tasks. (components/workspace/tasks.tsx:97) | Native or static | Drifting motif | Fade in | Not verified |
| Button · {name} · {work.length} open · {work.filter(overdue).length} overdue (components/workspace/tasks.tsx:101) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dropdown · Status (components/workspace/tasks.tsx:117) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Dropdown · Priority (components/workspace/tasks.tsx:129) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Button · New task (components/workspace/tasks.tsx:142) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Success · {message} (components/workspace/tasks.tsx:149) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Empty · No matching tasks (components/workspace/tasks.tsx:150) | Native or static | Drifting motif | Fade in | Not verified |
| Status · div (components/ui/feedback.tsx:40) | Native or static | Drifting motif | Status fade | Not verified |
| Card · Card (components/workspace/tasks.tsx:152) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Accordion · {comments.map((c) => ( &lt;div key={c.id} className="py-2 whitespace-pre-wrap">  (components/workspace/library.tsx:146) | Native or static | Drifting motif | Expand and collapse | Not verified |
| Toggle · Comments ( {comments.length} ) (components/workspace/library.tsx:147) | Press and ink | Drifting motif | Ink and press | Not verified |
| Form · {data.rights.upload && ( &lt;Input type="file" name="file" id={'file-' + taskId} (components/workspace/library.tsx:154) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Input · Comment (components/workspace/library.tsx:172) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Attachment (components/workspace/library.tsx:174) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Button · Post comment (components/workspace/library.tsx:176) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dropdown · Task status (components/workspace/tasks.tsx:166) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Button · Edit task (components/workspace/tasks.tsx:205) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Delete task (components/workspace/tasks.tsx:219) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Previous (components/workspace/tasks.tsx:226) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Next (components/workspace/tasks.tsx:227) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dialog · {title} (components/operations.tsx:144) | Entry only | Drifting motif | Enter and exit | Not verified |
| Form · {feedback} (components/operations.tsx:145) | Native or static | Drifting motif | Focus and feedback | Not verified |
| Button · Cancel (components/operations.tsx:159) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · {confirm} (components/operations.tsx:162) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Checkbox · official (components/workspace/tasks.tsx:268) | Native or static | Drifting motif | Draw check | Not verified |
| Dropdown · Event (components/workspace/tasks.tsx:271) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Input · Title (components/workspace/tasks.tsx:287) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Description (components/workspace/tasks.tsx:296) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Dropdown · Priority (components/workspace/tasks.tsx:304) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Dropdown · Assign to (components/workspace/tasks.tsx:312) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Input · Due (local time) (components/workspace/tasks.tsx:327) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Button · New checklist (components/workspace/checklists.tsx:24) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Success · {message} (components/workspace/checklists.tsx:29) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Empty · No checklists yet (components/workspace/checklists.tsx:30) | Native or static | Drifting motif | Fade in | Not verified |
| Card · {list.description && &lt;p>{list.description}&lt;/p>} {list.items.map((item) =>  (components/workspace/checklists.tsx:32) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Checkbox · input (components/workspace/checklists.tsx:40) | Native or static | Drifting motif | Draw check | Not verified |
| Button · Start run (components/workspace/checklists.tsx:59) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Empty · No runs yet. (components/workspace/checklists.tsx:77) | Native or static | Drifting motif | Fade in | Not verified |
| Card · {rights.canReview && run.status !== 'signed_off' && ( &lt;Button disabled={actio (components/workspace/checklists.tsx:79) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Button · Sign off (components/workspace/checklists.tsx:88) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Title (components/workspace/checklists.tsx:127) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Description (components/workspace/checklists.tsx:128) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Items (components/workspace/checklists.tsx:135) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Sign-off notes (components/workspace/checklists.tsx:147) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Success · Use Submissions to upload event photos and videos with an expiry deadline. (components/workspace/assets.tsx:42) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Button · Upload asset (components/workspace/assets.tsx:44) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Success · {message} (components/workspace/assets.tsx:47) | Native or static | Drifting motif | Confirmation fade | Not verified |
| Empty · No assets yet (components/workspace/assets.tsx:48) | Native or static | Drifting motif | Fade in | Not verified |
| Card · {asset.uploadedBy && &lt;p>Uploaded by {asset.uploadedBy.fullName}&lt;/p>} {asse (components/workspace/assets.tsx:51) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · Download (components/workspace/assets.tsx:63) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Button · {asset.status === 'draft' ? 'Send to leadership' : 'Approve'} (components/workspace/assets.tsx:74) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Reject (components/workspace/assets.tsx:77) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Delete (components/workspace/assets.tsx:87) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Input · Title (components/workspace/assets.tsx:131) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Dropdown · Category (components/workspace/assets.tsx:132) | Native or static | Drifting motif | Focus signal, native options | Not verified |
| Input · File (components/workspace/assets.tsx:139) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Review notes (components/workspace/assets.tsx:155) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Input · Search the roster (app/workspaces/[code]/page.tsx:206) | Native or static | Drifting motif | Label and focus signal | Not verified |
| Empty · No matching members (app/workspaces/[code]/page.tsx:213) | Native or static | Drifting motif | Fade in | Not verified |
| Card · {!m.isActive && &lt;Badge>Inactive&lt;/Badge>} (app/workspaces/[code]/page.tsx:216) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Card · Card (app/workspaces/[code]/page.tsx:229) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Link · Attendance (app/workspaces/[code]/page.tsx:240) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Venues (app/workspaces/[code]/page.tsx:241) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Membership (app/workspaces/[code]/page.tsx:242) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Button · Close navigation (components/member-sidebar.tsx:111) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Navigation · Member navigation (components/member-sidebar.tsx:119) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Sign Out (components/member-sidebar.tsx:156) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Button · Toggle navigation menu (components/member-sidebar.tsx:175) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Not verified |
| Dialog · Navigation (components/member-sidebar.tsx:193) | Entry only | Drifting motif | Enter and exit | Not verified |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |

## error boundary

| Element and source | Current behavior | Constant | Interaction | Status |
|---|---|---|---|---|
| Page and pause control | No ambient control | Drifting motif | Pause and resume | Pause and resume measured |
| Card · Card (app/error.tsx:9) | Section reveal | Drifting motif | Reveal, elevation and press if actionable | Not verified |
| Error · Try again, or return to the homepage. (app/error.tsx:11) | Native or static | Drifting motif | Alert reveal | Not verified |
| Button · Try again (app/error.tsx:13) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | Both widths exercised |
| Link · Go home (app/error.tsx:14) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Dashboard (components/navbar.tsx:32) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign in (components/navbar.tsx:37) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Join (components/navbar.tsx:40) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Primary navigation (components/navbar.tsx:48) | Native or static | Drifting motif | Move selection, press | Not verified |
| Tab · {value + ' theme'} (components/adaptive-nav.tsx:43) | Native or static | Drifting motif | Slide selection | Not verified |
| Link · {user ? 'Dashboard' : 'Sign in'} (components/navbar.tsx:61) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Navigation · Quick navigation (components/adaptive-nav.tsx:131) | Native or static | Drifting motif | Move selection, press | Not verified |
| Button · Toggle navigation menu (components/navbar.tsx:78) | Press and ink | Drifting motif | Lift, ink, 0.96 press, busy and result where supplied | 390 px exercised |
| Menu · compact-navigation (components/navbar.tsx:93) | Native or static | Drifting motif | Enter and exit | Not verified |
| List · ul (components/footer.tsx:48) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Home (components/footer.tsx:50) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Events &amp; Workshops (components/footer.tsx:55) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Committees &amp; Team (components/footer.tsx:60) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · About CSI GCET (components/footer.tsx:65) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:75) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · Join the Branch (components/footer.tsx:77) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Sign In (components/footer.tsx:82) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Email Verification (components/footer.tsx:87) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Password Recovery (components/footer.tsx:92) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| List · ul (components/footer.tsx:102) | Native or static | Drifting motif | Item entry, removal and move | Not verified |
| Link · {address} (components/official-contact.tsx:9) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Data Protection &amp; Privacy (components/footer.tsx:105) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Terms of Use (components/footer.tsx:110) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · GCET Official Website (components/footer.tsx:115) | Press and ink | Drifting motif | Focus, press and ink | Both widths exercised |
| Link · Skip to main content (components/site-chrome.tsx:26) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Destination links (mapped) (components/adaptive-nav.tsx:100) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
| Link · Brand home (components/adaptive-nav.tsx:76) | Press and ink | Drifting motif | Focus, press and ink | Not verified |
