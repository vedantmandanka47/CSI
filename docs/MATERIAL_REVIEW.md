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
