# Local Environment Setup Guide (Docker-Free)

This document provides the exact, step-by-step procedure to set up, initialize, and verify the CSI GCET SB platform from a clean clone.

---

## 1. Prerequisites

Verify that your local system has the required tooling installed:

```bash
node -v    # Must be >= v24.0.0 (see .nvmrc)
npm -v     # Must be >= v11.0.0
psql -V    # PostgreSQL CLI client (PostgreSQL 16+ or 18+)
git -v     # Git version control
```

PostgreSQL must be running locally on `localhost:5432`.

---

## 2. One-Time Database Setup

Connect to PostgreSQL as a superuser (`postgres`) using the `psql` CLI (required for `\c` database connection switching) and execute the database setup script after replacing `<choose-locally>` with local passwords:

```bash
# In psql:
psql -v ON_ERROR_STOP=1 -U postgres -f scripts/database/db-setup.sql
```

This creates:
- Roles: `csi_migrator` (schema owner & DDL) and `csi_app` (runtime DML only).
- Databases: `csi_gcet_dev` and `csi_gcet_test`.
- Extensions: `citext` and `btree_gist`.
- Default privileges: Grants DML permissions on public schema tables to `csi_app`.

---

## 3. Environment Configuration

Copy the example environment files for both applications:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

### Generate Cryptographic Secrets
Run the secret generator to print fresh cryptographic secrets to stdout:

```bash
npm run gen:secrets
```

Copy the generated secrets into `apps/api/.env`:
- `SESSION_SECRET` (>= 32 random bytes)
- `CSRF_SECRET` (>= 32 random bytes)
- `APP_ENCRYPTION_KEY` (32 bytes hex for AES-256-GCM)
- `QR_KEY_ID`, `QR_SIGNING_PUBLIC_KEY`, `QR_SIGNING_PRIVATE_KEY` (Ed25519)

Ensure the database passwords in `DATABASE_URL` and `MIGRATION_DATABASE_URL` match your local setup.

---

## 4. Install Dependencies

Install all monorepo dependencies using the committed lockfile:

```bash
npm ci
```

---

## 5. Database Migration and Seeding

Apply Prisma migrations and seed the initial roles and committees:

```bash
# Run migrations on csi_gcet_dev using csi_migrator role
npm run db:migrate

# Seed initial 8 roles and 4 committees (no demo users per Hard Rule 8)
npm run db:seed
```

---

## 6. First Administrator Creation

Bootstrap the first President on an empty installation. The command name is retained for compatibility.

```bash
# Local development bootstrap:
npm run bootstrap:admin

# Remote / Staging / Production bootstrap (requires explicit confirmation):
npm run bootstrap:admin -- --production
```
Follow the prompts to enter your President email and choose or generate a secure one-time password. Production bootstrapping enforces a safety gate requiring explicit confirmation phrase entry (`CONFIRM_PRODUCTION_BOOTSTRAP`) and verifies that no President has ever been appointed. The initial term lasts one year. Standalone Admin assignments have no administrative privileges. Existing installations require an explicitly authorized first appointment.

---

## 7. Verification Gates

Run all quality checks to verify the installation:

```bash
npm run check:colors      # Zero color literals outside tokens.css
npm run check:contrast    # Configured color token contrast ratios pass
npm run check:content     # No [CONTENT NEEDED] or banned compliance phrases
npm run lint              # ESLint across all workspaces and scripts
npm run typecheck         # TypeScript strict compilation
npm run test              # Jest & Vitest unit and integration suites
npm run build             # Full monorepo production build
```

---

## 8. Running Development Servers

Start both the NestJS API (`http://localhost:4000`) and the Next.js frontend (`http://localhost:3000`) concurrently:

```bash
npm run dev
```

Navigate to `http://localhost:3000/health` in your browser to verify that the Next.js reverse proxy connects end-to-end with the NestJS API.


## Account email

Run a local SMTP inbox such as Mailpit on localhost port 1025 before testing signup or recovery. For an unauthenticated inbox set both `MAIL_USER` and `MAIL_PASS` to empty strings. Read verification and reset links in the local inbox. The API never returns the links. Verification expires after 24 hours and password reset after one hour.

### Version 1 authority and access

Apply the president_authority migration with the API stopped. Verify the serving President before reopening access. The migration adds Treasurer and Mentor roles and keeps former Admin records for historical reporting. It never chooses a successor. A populated installation with no President needs an authorized, dated role assignment to the verified incumbent, an audit entry and revocation of old sessions before cutover.

- **President settings** at `/admin/settings` covers appointments, permissions, committees, version history and normal handover. Set the reason, preview the changes and apply the reviewed version. A stale version needs a new preview.
- **Manage accounts** at `/admin/people` lets leadership suspend or restore an account with a reason. Suspension ends sessions. An active VP can use the emergency transfer panel to appoint another eligible member.
- **Bulk changes** accepts a JSON array of up to 100 actions. The exported access snapshot contains private records. Treat it as an inventory and keep it out of source control. Only the action array is accepted for import.
- **Restoration** creates a fresh revision of permission overrides and committee switches. It leaves appointments, committee names, suspensions and presidential succession unchanged. Change those separately.
- **Emergency rollback** requires a compatible build that preserves President-only access. Reverting to a build that recognizes legacy Admin grants could reinstate retired privileges. Reconcile assignments and revoke sessions before reopening a restored installation.

Example bulk changes for a committee role

```json
[
  { "kind": "rule", "subject": "subcore", "permission": "assets.upload", "value": "deny" },
  { "kind": "rule", "subject": "core", "permission": "venue.book", "value": "inherit" }
]
```

### Version 1 account access

Apply the account security migration before starting the updated API. A new signup during an open drive can use any valid email address. Verification opens the application dashboard. Paid access waits for the Phase 3 approval workflow. Existing active accounts retain their current assignments for review.

Open **Dashboard → Account security** to verify a separate recovery email or end other sessions. To recover access, enter the primary address on the password reset page and select delivery to the verified backup address. Replacing a backup requires the current password and a new verification code.

President, VP and Treasurer sessions require an authenticator. On first sign-in, paste the emailed setup code, enter the private key as a time-based account in an authenticator app and submit the six-digit code within ten minutes. Use the app for subsequent sign-ins. Old password-only sessions cannot exercise privileged roles. Password recovery leaves the authenticator in place. Keep APP_ENCRYPTION_KEY stable and backed up securely. There is no self-service lost-authenticator reset in this phase.

For deployment, set `PUBLIC_APP_URL` to the public HTTPS frontend origin. Configure `MAIL_HOST`, `MAIL_PORT`, `MAIL_FROM`, `MAIL_USER` and `MAIL_PASS` on the API server. Use port 465 for implicit TLS or a port supporting STARTTLS. Leave the credentials empty for an unauthenticated relay. Test both messages with a controlled mailbox before release.

Delivery runs in the API process without a persistent queue. Monitor the API log for delivery failures. After fixing delivery, request a new link at `/verify-email` or `/forgot-password`.
