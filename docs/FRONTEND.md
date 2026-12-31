| [README](../README.md) | [**Frontend**](FRONTEND.md) | [Backend](BACKEND.md) | [Database](DATABASE.md) | [Guide to Upload](GUIDE_TO_UPLOAD.md) | [License](../LICENSE) |
| :---: | :---: | :---: | :---: | :---: | :---: |

# Frontend

[apps/web](../apps/web) runs Next.js App Router with TypeScript and Tailwind. The public pages and signed-in dashboard share the same site. Use the [local setup](../README.md#run-locally) before starting either application.

## Start and build

From the repository root, use `npm run dev` for both apps. To run just the web app against a running API, use `npm run dev --workspace=apps/web`. Build with `npm run build --workspace=apps/web` after building the shared package. Workspace commands keep the manifest and icon paths relative to the web app.

| Area | Where to look |
| --- | --- |
| Public pages, login and administration | [Route tree](../apps/web/src/app) |
| Navigation, dialogs, uploads and status messages | [Shared components](../apps/web/src/components) |
| Colors, shapes, focus and motion | [Styles](../apps/web/src/styles) and [design guide](../DESIGN.md) |
| API calls, timeouts and session handling | [API client](../apps/web/src/lib/api-client.ts) |
| Browser tests | [Test guide](../tests/browser/README.md) |

## Connect the API

Set `PUBLIC_APP_URL` to the browser-facing origin and `API_INTERNAL_URL` to the API origin without a trailing `/api`. Configure both before building. The [Next.js rewrite](../apps/web/next.config.ts) forwards browser requests under `/api/*`. Server-rendered pages also need to reach the API directly. Never expose private credentials through `NEXT_PUBLIC_*`.

## Check a change

Run `npm run typecheck --workspace=apps/web`, `npm run lint --workspace=apps/web` and `npm test --workspace=apps/web`. Check desktop and mobile in both themes. Verify keyboard focus, reduced motion, navigation, uploads and recovery from a failed request. Check verification pages with a pending response before checking a confirmed result. Keep QR codes and document contents still.

For the proposed Vercel setup and promotion rules, see [Guide to Upload](GUIDE_TO_UPLOAD.md).
