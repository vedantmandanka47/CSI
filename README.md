| [**README**](README.md) | [Frontend](docs/FRONTEND.md) | [Backend](docs/BACKEND.md) | [Database](docs/DATABASE.md) | [Guide to Upload](docs/GUIDE_TO_UPLOAD.md) | [License](LICENSE) |
| :---: | :---: | :---: | :---: | :---: | :---: |

# CSI GCET Student Branch

The web platform for the **Computer Society of India Student Branch** at G H Patel College of Engineering & Technology, Vallabh Vidyanagar, Gujarat. Students can discover events, register, check in and share verifiable records. Committee teams coordinate the work behind each event, and branch administrators manage membership and academic terms.

[Local setup](#run-locally) · [Testing](#run-checks) · [Design system](DESIGN.md)

> [!IMPORTANT]
> This repository is proprietary. Review the [license](LICENSE) before use. Modification and forking require explicit authorization.

## What you can do

| Audience | Workflows | Starting points |
| --- | --- | --- |
| Visitors | Browse events, register as a guest, verify a certificate or activity passport | `/events`, `/verify` |
| Students and members | Create an account, verify email, manage registrations and waitlists, display a rotating QR pass, export an activity passport | `/register`, `/dashboard`, `/id-card`, `/passport` |
| Volunteers and committees | Record attendance, sync queued check-ins, track tasks, run checklists and submit [committee work](docs/V1_COMMITTEE.md) | `/scanner`, `/workspaces` |
| Branch administrators | Assign tasks, review applications, schedule recruitment, reserve venues, manage attendance and roll over academic terms | `/admin/members`, `/admin/drives`, `/admin/venues`, `/admin/attendance`, `/admin/terms` |

The API checks permissions and committee tenure. Available actions depend on the signed-in user's assignments.

### Branch finances

Open [Branch finances](docs/V1_FINANCE.md) from the dashboard for event budgets, sponsor commitments, receipt review, adjustments and annual statements. The membership payments page shows fee totals. The finance page shows what the branch can spend.

### Event calendar

Members can review verified events and announced skills on their dashboard. The same history appears in the expiry ZIP. See [reports and corrections](docs/V1_ATTENDANCE.md#personal-reports-and-corrections).

Use [Certificate tasks](docs/V1_CERTIFICATES.md) to review externally designed PDFs, deliver signed copies and manage replacements. Members download their PDFs from the dashboard. Anyone can check an original file at `/verify`. Deployment requires OpenSSL and a configured CSI signer.

Open [Annual handover](docs/V1_HANDOVER.md) at `/admin/handover` to choose unfinished events, reconcile funds and download records before the President closes the term.

Open [Event documents](docs/V1_COMMITTEE.md#event-documents-and-media) at `/documents` for approved files shared with your role. Motion photos, reels and videos expire within seven days of upload. Download archival copies before the displayed deadline.

Open [Attendance](docs/V1_ATTENDANCE.md) at `/admin/attendance` to preview registration lists, run sessions, review check-ins or download approved columns. Guests can request a temporary QR on the public event page.

Use [Event planning](docs/V1_EVENTS.md) from the dashboard to propose events, review recurring dates and publish confirmed bookings. Registration for new events happens on the organizer’s external site.

![Desktop event calendar showing search, category filters and a workshop registration card](tests/browser/references/calendar-1440.png)

The [mobile view](tests/browser/references/calendar-360.png) and desktop screenshot use synthetic event data from the browser tests.

## Repository map

This npm workspaces monorepo shares TypeScript contracts between the frontend and API. Browser requests go through the Next.js `/api` proxy. Server-rendered pages use `API_INTERNAL_URL` to reach NestJS directly.

| Path | Contents |
| --- | --- |
| [apps/web](apps/web) | Next.js App Router, React, Tailwind CSS, shared controls and page layouts |
| [apps/api](apps/api) | NestJS modules, sessions, permissions, audit logging and file storage |
| [apps/api/prisma](apps/api/prisma) | PostgreSQL schema, migrations and seed data |
| [packages/shared](packages/shared) | Zod schemas, types, role definitions and shared validation |
| [tests](tests) | Unit, component, API integration and Playwright browser tests |
| [scripts](scripts) | Database setup, backups, administrator bootstrap and design checks |

## Run locally

Use the Node.js version in [`.nvmrc`](.nvmrc), npm 11 or later, PostgreSQL 16 or later with `psql`, and a local SMTP inbox such as Mailpit. Run commands from the repository root.

### 1. Install dependencies and configure PostgreSQL

```sh
npm ci
npm run build:shared
```

For a new local installation, open [db-setup.sql](scripts/database/db-setup.sql) and choose local passwords for the two roles. Keep those passwords out of Git. Run each block as a PostgreSQL administrator in the database named below. In psql, the `\c` commands switch databases automatically.

| Block | Connect to | Purpose |
| --- | --- | --- |
| 1 | `postgres` | Create the application and migration roles and the two databases |
| 2 | `csi_gcet_dev` | Enable extensions and grant development privileges |
| 3 | `csi_gcet_test` | Enable extensions and grant test privileges |

### 2. Configure the applications

Copy [the API example](apps/api/.env.example) to `apps/api/.env` and [the web example](apps/web/.env.example) to `apps/web/.env`. Preserve any existing local configuration.

```sh
npm run gen:secrets
```

Save the generated session, CSRF, encryption and QR signing values in the API environment file. Keep the generated output private.

- In the API environment, point `DATABASE_URL` at `csi_gcet_dev` as `csi_app` and `MIGRATION_DATABASE_URL` at the same database as `csi_migrator`.
- Set `PUBLIC_APP_URL` to `http://localhost:3000` in both applications. Set the web application's `API_INTERNAL_URL` to `http://localhost:4000`.
- Start the local SMTP inbox on port 1025 and check the API's `MAIL_*` settings. Verification and password reset links arrive in that inbox.

See [SETUP.md](SETUP.md) for the environment variables and administrator setup.

### 3. Initialize and start

```sh
npm run db:generate --workspace=apps/api
npm run db:migrate:deploy
npm run db:seed
npm run bootstrap:admin
npm run dev
```

The seed creates roles and committees. Run the interactive administrator bootstrap once for a new installation.

Open [the site](http://localhost:3000). Check [API liveness](http://localhost:3000/api/health) and [database readiness](http://localhost:3000/api/health/ready) through the frontend proxy. The [diagnostics page](http://localhost:3000/health) requires an administrator account.

## Run checks

Run typechecking and builds sequentially because Next.js regenerates route types during a build.

```sh
npm run check:colors
npm run check:contrast
npm run check:content
npm run typecheck
npm run typecheck:browser
npm run lint
npm test
npm run build
npm run audit:deps
```

### Browser tests

```sh
npx playwright install chromium
npm run test:browser
```

Playwright builds the frontend and starts local servers on ports 34781 and 34782. Each test gets an isolated browser session with synthetic API responses. See the [browser test guide](tests/browser/README.md) for focused runs, failure traces and screenshot review.

Run `npm run build` with `API_INTERNAL_URL=http://127.0.0.1:4000`, then `npm run test:browser:live`. The [Version 1 release rehearsal](docs/V1_RELEASE.md) starts isolated PostgreSQL, SMTP, API and web processes. It requires PostgreSQL server tools, Chromium and free local ports 4000 and 34781.

### API integration tests

> [!WARNING]
> These tests delete records. Use a disposable local `csi_gcet_test` database on port 5432. Set both database URLs in the test shell to that database using their respective roles. Use a separate storage directory for test files.

```sh
npm run db:migrate:deploy
npm run test:e2e --prefix apps/api
```

## Release checks

Reviewed changes land on `main`. The `web-deployed` branch selects the revision for the planned hosted beta. See the [Guide to Upload](docs/GUIDE_TO_UPLOAD.md) for service setup, promotion and rollback.

For Version 1 Beta, review the [pre-deployment audit](docs/PREDEPLOY_REPORT.md) and complete the [owner checklist](docs/OWNER_CHECKLIST.md) before opening recruitment.

Verify the public HTTPS origin and email delivery, confirm the branch's Terms and Privacy wording, and test camera scanning and native sharing on physical devices. The [design system](DESIGN.md) documents the WCAG 2.2 AA target and responsive behavior.

## Governance and license

The [license](LICENSE) places authority with the acting Faculty Advisor and Executive Committee. It sets out the authorization process, leadership tenure, distribution terms and warranty disclaimer.

Copyright © 2026 CSI GCET SB. All rights reserved.
