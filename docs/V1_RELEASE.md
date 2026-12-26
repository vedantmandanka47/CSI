# Version 1 release rehearsal

The release candidate runs on `funcadd`. Merge the reviewed commits into `main` with a merge commit to begin Beta. Production deployment and opening the membership drive are separate decisions.

## Reproduce the local rehearsal

Use Node 24, npm 11, Playwright Chromium, OpenSSL and PostgreSQL client and server tools on PATH. Run as a regular user. Reserve loopback ports 4000 and 34781. Set `API_INTERNAL_URL=http://127.0.0.1:4000` before building. The Next.js rewrite is compiled into the build.

```sh
npm ci
npx playwright install chromium
npm run build
npm run test:browser:live
npm run lifecycle:drill
```

The live suite creates a temporary password-protected PostgreSQL cluster, migration owner, restricted application role, mail sink and storage directory. It reverses and reapplies the legacy schema before applying the forward-only Version 1 migrations. It checks annual report permissions and removes a queued test file. The API and web builds run in production mode with synthetic accounts. The SMTP sink rejects all three attempts for the first MFA message. A second login must complete setup and authenticate. The suite stops its own servers and cluster on exit.

Run the browser regression suite separately with `npm run test:browser`. Run database integration tests only on a freshly provisioned disposable test database as described in CI. Those suites clear records. Never use the deployment database for tests.

## Phase 14 evidence

| Check | Local result |
| --- | --- |
| Production builds, lint, workspace and browser types | Passed |
| Color tokens, contrast and content checks | Passed |
| Production dependency audit | Passed at high severity threshold |
| Unit and isolated API integration tests | 862 and 212 passed |
| Browser regression tests | 44 passed |
| Live Chromium journeys | 4 passed |
| Recovery | Rotated a stale backup, restored a current dump, replayed erasures twice and verified the surviving account |

The live tests covered student signup and verification, member ID and passport access, denied member access to handover, President MFA and administration, install manifest and icons. Five public pages fit a 360 × 760 viewport. Each exposed a main landmark and heading and accepted keyboard navigation through the skip link. A local run measured navigation durations of 613 ms for home, 92 ms for events, 104 ms for verification, 73 ms for login and 67 ms for registration. These are single local samples. Real devices, assistive technology, sustained load, external mail delivery and the hosted proxy still need verification on the deployment host.

## Deploy and monitor

1. Record the candidate and previous release SHAs. Close recruitment, stop writes and make a verified pre-upgrade database and storage backup. Preserve the current erasure journal separately. Verify the restore in isolation before changing the host.
2. Follow the [operations runbook](OPERATIONS_RUNBOOK.md). Keep the runtime and migration accounts separate. Set the public HTTPS origin, loopback API URL, SMTP credentials, session and encryption secrets, QR keys, private storage and [certificate signer](V1_CERTIFICATES.md). Provision the service-owned lifecycle directory at `/var/lib/csi-gcet/lifecycle` with mode 0700 and set `CSI_LIFECYCLE_DIR` on one worker only.
3. Deploy migrations and seed system roles with the migration owner. Check existing leadership and appointments before bootstrapping a first President. Preserve existing accounts for manual validation. Keep deletion jobs disabled until leadership and Mentor holds are verified.
4. Install the updated service units, run `systemctl daemon-reload`, follow the [production activation and CalVer procedure](OPERATIONS_RUNBOOK.md#production-release-requirements) for the restart, then check `/api/health` and `/api/health/ready` through the proxy. Check the web dashboard, scanner camera permission, real test inbox, signer verification and President MFA. Confirm access restrictions from a member account.
5. Watch the service journal for failed mail, storage and database jobs. Review the President's lifecycle monitor, certificate queue, handover pending files, free disk, daily dump age and weekly archive verification. Investigate any failing readiness probe, persistent backlog or missed daily backup. Keep credentials, email addresses, tokens and document contents out of incident reports.
6. Before opening Join, have leadership rehearse the current prices, dates, Treasurer QR, confirmation, approval, receipt, rejection, offline refund and emergency closure. Check the seven-day retention window for both database and storage copies, including missed backup days.

## Stop and recover

If access checks, migration, delivery or reconciliation fail, keep Join closed. Stop traffic, scheduled writes and outbound mail. Record the failing SHA, migration and time. Preserve new transactions for reconciliation. Roll back only the application if the previous release is compatible with the current schema.

For incompatible schemas, restore the matching database and files into a fresh isolated target. Use the [lifecycle recovery procedure](V1_LIFECYCLE.md) with the latest journal and replay deletions before any access. Keep the restored instance isolated if the journal is missing. Reconcile payments, approvals and deletions since the backup. Verify roles, session revocation, balances and readiness before switching traffic. Re-enable one scheduler and check for duplicate deliveries. Never run test rollback scripts on a deployment.
