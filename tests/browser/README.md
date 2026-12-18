# Frontend regression tests

Use the repository Node version and run these commands at the repository root after `npm ci`.

```sh
npx playwright install chromium
npm run typecheck:browser
npm run test:browser
```

The browser command builds shared types and the production frontend. Playwright starts its own Next.js process on 127.0.0.1 port 34781 and a public fixture server on port 34782. Occupied ports cause startup to fail. The API E2E suite runs separately.

Each test gets a fresh browser context and synthetic session. The fixture intercepts browser API requests and blocks external origins. Unhandled API requests and uncaught page errors fail the test. The public fixture server supplies the homepage during server rendering. Keep real credentials, database records, mail links and membership QR tokens out of these fixtures.

## Review failures

With a current production build, run a focused case using `npx playwright test -g "member joins"`. To inspect a failed run, pass the local path of its trace to `npx playwright show-trace`. CI retains failure traces and screenshot differences for five days.

The calendar references use Windows Chromium at 360 × 800 and 1440 × 900. Default runs cannot update them. Review actual and diff images in `test-results/browser` before accepting an intentional change. After review, regenerate only the calendar references and check the resulting files in `tests/browser/references`.

```sh
npx playwright test -g "calendar reference" --update-snapshots=changed
npx playwright test -g "calendar reference"
```
