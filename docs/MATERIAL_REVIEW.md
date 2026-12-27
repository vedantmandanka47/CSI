# Material design review

The visual baseline is commit `7b1ebf7`. It supported light mode only.
The review covers all 36 page routes at 390, 820 and 1440 CSS pixels in Chromium.
The event, workspace and verification routes use deterministic fixture identifiers.
These checks cover layout, navigation and initial states. Empty fixture tables do
not establish that every populated, error or privileged state works.

Build the web workspace with API_INTERNAL_URL set to http://127.0.0.1:34782
and PUBLIC_APP_URL set to http://127.0.0.1:34781. Then run
`npx playwright test --config playwright.visual.config.ts`.
The dedicated configuration uses the regular browser suite's two loopback
servers and request fixtures. It needs no database, login or outgoing mail.
Screenshots and route reports are written to ignored `test-results/material`
folders. Keep baseline and review captures separately.

The layout pass suppresses the session intro so animations cannot conceal
controls. Test the first visit and reduced-motion experience separately.
Review the focus order, overflow, navigation boundaries, status messages,
logo, membership QR and document surfaces at each breakpoint. Check theme
contrast with `node scripts/validation/check-contrast.mjs` and inspect
representative screenshots before accepting new visual references.

## Phase 10 review scope

The local gallery compares the original light-only layout, the approved Phase 4
captures and Phase 10. The original and Phase 4 workspace directory captures
followed a single assignment to its detail view. Their venue screen showed a
restricted state. Phase 10 uses multiple synthetic assignments and a permitted
venue user so both layouts appear. It also includes synthetic accounts, rooms
and health timestamps. Differences in these examples are fixture changes.

The visual suite checks the final pathname, HTTP response, page heading,
theme, document width and known error messages. It confirms the directory,
account, venue and membership QR elements render. The visual fixtures use the
same local test servers as the browser tests. No live accounts are needed.
Screenshots are full-page captures. A fixed phone bar can appear over content
at the bottom of the first viewport in a still image.

### NOT VERIFIED

- Manual inspection of every pixel and interaction in all 216 captures.
  Browser checks cover initial states and selected flows. They do not cover
  every role combination, validation error, dialog, lengthy record or empty state.
- Full WCAG AA conformance, every contrast combination, screen reader behavior,
  high zoom, forced colors and all keyboard paths.
- Firefox, WebKit, physical devices, installed PWA behavior and real offline sync.
- Physical QR scanning, camera permissions on devices, print fidelity, authentic
  signed documents and real certificate issuance or revocation.
- Live API, database and third-party integrations, deployment, production CSP,
  real mail, payments and production performance.
