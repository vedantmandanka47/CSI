# CSI GCET Student Branch Web Platform — Master Remediation & Optimization TODO

> **Status:** Active Execution Plan  
> **Repository:** `csi` (`csi-gcet-sb`)  
> **Tracking Document:** `docs/TODO.md`  
> **Baseline Commit:** `df899ba` (Branch: `fix/final-backend-security-audit`)  
> **Execution Policy:** Turn-by-turn sequential execution. Exactly one task completed, tested, and verified per turn.

---

## Executive Summary & Audit Synthesis

This document is the unified, authoritative remediation master plan for the CSI GCET Student Branch Management Platform. It integrates and resolves all findings across all independent audits and reviews:

1. **Brutally Honest Final Review (Nov 7, 2026):** Findings `B01` through `B27` (Critical `B01`–`B03`, High `B04`–`B18`, Medium `B19`–`B25`, Low `B26`–`B27`).
2. **Consolidated Source-Code Audit (Nov 6, 2026):** 55 Findings `F01` through `F55` spanning authentication, offline attendance sync, certificate worker races, passport atomicity, annual rollover scope, and backup storage paths.
3. **Monorepo Code Review Report (Nov 6, 2026):** Critical release blockers `CR-001` through `CR-004` and high-severity risks `HR-001` through `HR-011`.
4. **Backend Security Audit & Remediation (Groups A–E):** Runtime permissions rollback, archive extraction hardening, disaster recovery drill allowlists, composite foreign key referential integrity, and migration safety gates.

---

## Master Progress Dashboard

| Phase | Description | Total Tasks | Completed | In Progress | Pending |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Phase 0** | Critical Account & Authentication Blockers | 6 | 6 | 0 | 0 |
| **Phase 1** | Build Pipeline, Toolchain & Runtime Initialization | 5 | 5 | 0 | 0 |
| **Phase 2** | Core Domain Logic, Event Capacities & Role Boundaries | 8 | 8 | 0 | 0 |
| **Phase 3** | Attendance, Offline Sync & Scanner System | 7 | 7 | 0 | 0 |
| **Phase 4** | Document Engine, Batch Processing & File Storage Durability | 9 | 2 | 0 | 7 |
| **Phase 5** | Annual Rollover, Checklists, Workspaces & Transactions | 5 | 0 | 0 | 5 |
| **Phase 6** | Privacy, Data Protection, DPDP & Retention System | 4 | 1 | 0 | 3 |
| **Phase 7** | Network Security, HTTP Headers, CSRF & Rate Limiting | 6 | 0 | 0 | 6 |
| **Phase 8** | Database, Disaster Recovery, Backup & Archive Safety | 7 | 4 | 1 | 2 |
| **Phase 9** | API Validation, Error Handling, Client Resilience & E2E | 4 | 0 | 0 | 4 |
| **Phase 10** | Production Operations, Deployment Recipes & Documentation | 5 | 0 | 0 | 5 |
| **TOTAL** | **Comprehensive Full-Platform Remediation** | **66** | **33** | **0** | **33** |

---

## Detailed Remediation Tasks

---

### Phase 0: Critical Account & Authentication Blockers (Immediate Priority)

- [x] **TASK-001 [CRITICAL] [B01 / F01 / CR-002]: Invalidate & Strip Password Reset Token Leak from API & UI**
  - **Severity:** Critical (CVSS 9.8 / Account Takeover)
  - **Completed:** 
    - Removed `resetToken` completely from `forgotPassword` return type and implementation in `apps/api/src/modules/auth/auth.service.ts`.
    - Made response strictly uniform (`{ message: 'If an account exists with this email, a password reset link has been sent.' }`), eliminating email enumeration.
    - Added automated invalidation of existing unused reset tokens for the user upon new request.
    - Removed `resetToken` state, debug display, and direct reset link from `apps/web/src/app/forgot-password/page.tsx`.
    - Updated `tests/e2e/auth.e2e-spec.ts` with strict negative security assertion (`expect(forgotRes.body.resetToken).toBeUndefined()`).
    - Added comprehensive unit tests in `tests/unit/api/modules/auth/auth.service.spec.ts` (12/12 passing). 100% clean typecheck and lint pass.
  - **Severity:** Critical (CVSS 9.8 / Account Takeover)
  - **Affected Files:**
    - `apps/api/src/modules/auth/auth.service.ts` (`forgotPassword`)
    - `apps/api/src/modules/auth/auth.controller.ts` (`forgotPassword`)
    - `apps/web/src/app/forgot-password/page.tsx`
    - `tests/unit/api/modules/auth/auth.service.spec.ts`
  - **Problem:** `forgotPassword()` returns `{ ...genericResponse, resetToken }` with a comment stating "Returned in dev/test for verification" without any environment gate. The public, CSRF-exempt controller passes this directly to the client, and the frontend displays the raw token and a direct reset link. Anyone knowing an email address can reset the password of any account (including Admin/President). It also leaks whether an email exists.
  - **Remediation Plan:**
    1. Remove `resetToken` completely from `forgotPassword` return type and implementation.
    2. Ensure response is 100% constant-time and identical regardless of whether email exists or is active.
    3. Remove debug token rendering and ready-made reset link from `apps/web/src/app/forgot-password/page.tsx`.
    4. Store only Argon2id/SHA-256 hash of reset token in database; raw token sent only via email (TASK-003).
    5. Invalidate all active reset tokens in the database.
    6. Add negative unit tests asserting the production API response never contains `resetToken`.

- [x] **TASK-002 [CRITICAL] [B02 / F05]: Fix Event Registration & Cancellation Route Authorization**
  - **Severity:** Critical (Core Functionality Broken / 403 Forbidden)
  - **Completed:**
    - Decorated `POST :id/register` and `POST :id/cancel` with `@Authenticated()` in `apps/api/src/modules/events/events.controller.ts`.
    - Verified `DenyByDefaultGuard` permits authenticated members (`RoleCode.MEMBER`) and rejects unauthenticated callers with 401 Unauthorized (instead of 403 Forbidden route misconfiguration).
    - Added comprehensive unit test suite in `tests/unit/api/modules/events/events.controller.spec.ts` (8/8 passed).
    - Added E2E tests in `tests/e2e/rbac-audit.e2e-spec.ts` for authenticated event registration and cancellation.
  - **Affected Files:**
    - `apps/api/src/modules/events/events.controller.ts` (`:id/register`, `:id/cancel`)
    - `tests/unit/api/modules/events/events.controller.spec.ts` (new)
    - `tests/e2e/rbac-audit.e2e-spec.ts`
  - **Problem:** Handlers `POST :id/register` (line 112) and `POST :id/cancel` (line 155) lack `@Authenticated()`, `@RequirePermission()`, or `@Public()`. The global `DenyByDefaultGuard` throws HTTP 403 "Route is not explicitly configured" for every logged-in member. Members cannot register for or cancel events anywhere on the platform.
  - **Remediation Plan:**
    1. Add `@Authenticated()` decorator to `registerMember` and `cancelRegistration` in `EventsController`.
    2. Verify CSRF guard integration for authenticated mutations.
    3. Add HTTP-level integration tests verifying an authenticated member can register, cancel, and receive waitlist promotion.

- [x] **TASK-003 [CRITICAL] [B03 / F02 / CR-003]: Implement Production Transactional Email Transport & Remove Verification Token Leak**
  - **Severity:** Critical (Identity Verification Bypass / Insecure Signup)
  - **Completed:**
    - Implemented production `EmailService` and global `EmailModule` (`apps/api/src/infra/email/`) using `nodemailer` and `MAIL_*` configuration from `env.ts`.
    - Added responsive, branded HTML & plain-text templates for email verification (24h expiry) and password reset (1h expiry).
    - Stripped `verificationToken` from `signup()` API response envelope in `apps/api/src/modules/auth/auth.service.ts` to prevent account takeover.
    - Updated `apps/web/src/app/register/page.tsx` to remove the debug token display and direct bypass link, instructing user to check their email inbox.
    - Wired `forgotPassword()` to send transactional password reset emails to active users with single-use reset links.
    - Added dedicated unit tests (`tests/unit/api/infra/email/email.service.spec.ts`) and updated `auth.service.spec.ts` asserting negative token exposure in response.
    - Verified complete end-to-end flow in `tests/e2e/auth.e2e-spec.ts` (11/11 passing).
  - **Affected Files:**
    - `apps/api/src/infra/email/email.service.ts` (new)
    - `apps/api/src/infra/email/email.module.ts` (new)
    - `apps/api/src/app.module.ts`
    - `apps/api/src/modules/auth/auth.service.ts` (`signup`, `forgotPassword`)
    - `apps/web/src/app/register/page.tsx`
    - `tests/unit/api/infra/email/email.service.spec.ts` (new)
    - `tests/unit/api/modules/auth/auth.service.spec.ts`
    - `tests/e2e/auth.e2e-spec.ts`
  - **Problem:** Signup returns `verificationToken` directly in HTTP response body; frontend displays a direct link to verify. No email-sending code exists in the entire repository (no Nodemailer, SES, Resend, or SendGrid). Anyone can register any email (including faculty) and instantly self-activate without mailbox access.
  - **Remediation Plan:**
    1. Remove `verificationToken` from `signup` API response envelope and UI registration page.
    2. Implement transactional email service (`nodemailer` SMTP with configuration via existing `MAIL_*` env vars).
    3. Add HTML/text email templates for signup verification and password reset.
    4. Separate `emailVerifiedAt` timestamp from executive membership approval (`membership_status`).
    5. Add unit and mock integration tests for email delivery failure and retry logic.

- [x] **TASK-004 [HIGH] [B04 / F03]: Prevent Re-activation of Deactivated/Rejected Accounts via Verification Tokens**
  - **Severity:** High (Administrative State Inversion)
  - **Completed:**
    - Hardened `AuthService.verifyEmail()` with an atomic conditional state gate requiring `user.status === UserStatus.PENDING`.
    - Executed conditional database mutation (`updateMany({ where: { id, status: PENDING }, data: { status: ACTIVE } })`) preventing race conditions or status overwriting on active/deactivated accounts.
    - Updated `MemberAdminService.rejectApplication()` to automatically revoke all outstanding verification tokens, password reset tokens, and active sessions upon application rejection.
    - Updated `UsersService.updateStatus()` to automatically purge outstanding verification tokens, reset tokens, and sessions whenever an account is transitioned to `INACTIVE` or `GRADUATED`.
    - Added unit tests in `auth.service.spec.ts` (asserting rejected/inactive/active/race states fail with `ACCOUNT_NOT_ELIGIBLE`), `member-admin.service.spec.ts`, and `users.service.spec.ts`.
    - Added integration assertions in `tests/e2e/auth.e2e-spec.ts` confirming inactive and rejected accounts cannot activate via old tokens (13/13 passing).
  - **Affected Files:**
    - `apps/api/src/modules/auth/auth.service.ts` (`verifyEmail`)
    - `apps/api/src/modules/admin/members/member-admin.service.ts` (`rejectApplication`)
    - `apps/api/src/modules/users/users.service.ts` (`updateStatus`)
    - `tests/unit/api/modules/auth/auth.service.spec.ts`
    - `tests/unit/api/modules/admin/member-admin.service.spec.ts`
    - `tests/unit/api/modules/users/users.service.spec.ts`
    - `tests/e2e/auth.e2e-spec.ts`
  - **Problem:** `verifyEmail()` unconditionally sets `status = ACTIVE` if the token is valid, without checking the user's current status. If an executive rejects or deactivates an applicant, the applicant can use their still-valid signup token to become active again.
  - **Remediation Plan:**
    1. Update `verifyEmail` to use an atomic conditional update allowing transition only from `PENDING` to `ACTIVE`.
    2. When an admin rejects or deactivates an account, immediately revoke/delete all outstanding verification and reset tokens for that user.
    3. Add tests verifying rejected or suspended accounts fail email verification.

- [x] **TASK-005 [HIGH] [B08 / HR-007]: Remove Raw Bearer Session Token from Login JSON Response Body**
  - **Severity:** High (Credential Exposure / Defense-in-Depth Breakdown)
  - **Completed:**
    - Stripped raw `sessionToken` from `AuthController.login()` JSON response envelope.
    - Preserved `HttpOnly`, `SameSite: Lax`, and `Secure` cookie session issuance via `res.cookie('csi_session', ...)`.
    - Verified `apps/web/src/components/auth-context.tsx` and `apps/web/src/lib/api-client.ts` operate strictly on browser cookie handling without relying on bearer tokens.
    - Added comprehensive unit test suite in `tests/unit/api/modules/auth/auth.controller.spec.ts` asserting negative exposure of `sessionToken` in the response body.
    - Added E2E assertions in `tests/e2e/auth.e2e-spec.ts` verifying `sessionToken` is undefined in the login response body.
  - **Affected Files:**
    - `apps/api/src/modules/auth/auth.controller.ts` (`login`)
    - `tests/unit/api/modules/auth/auth.controller.spec.ts` (new)
    - `tests/e2e/auth.e2e-spec.ts`
  - **Problem:** The login controller sets an `HttpOnly` cookie and simultaneously returns the raw `sessionToken` in the JSON response body ("for programmatic/mobile clients"). Any XSS, rogue browser extension, or client log can steal the session token that `HttpOnly` was specifically intended to protect.
  - **Remediation Plan:**
    1. Remove `sessionToken` from browser login response body.
    2. Ensure web frontend relies strictly on the `HttpOnly` cookie.
    3. If a mobile/API token flow is required later, implement a separate dedicated endpoint with distinct threat modeling and token lifecycle.
    4. Add test verifying login response contains user details but no token string.

- [x] **TASK-006 [HIGH] [HR-011 / F34]: Implement Conditionally Atomic Single-Use Token Consumption (Race Guard)**
  - **Severity:** High (Concurrent Token Reuse / TOCTOU Race Condition)
  - **Completed:**
    - Replaced unconditional `.update()` calls with atomic conditional `.updateMany()` queries enforcing `usedAt: null` and `expiresAt: { gt: new Date() }` in both `AuthService.verifyEmail` and `AuthService.resetPassword`.
    - Added atomic count verification rejecting requests with `INVALID_TOKEN` if `tokenConsumeResult.count === 0`, preventing concurrent token reuse and TOCTOU races under parallel requests.
    - Guarded `resetPassword` to enforce active status checks and conditionally update password hashes via `tx.user.updateMany({ where: { id, status: ACTIVE } })`.
    - Added unit test coverage in `auth.service.spec.ts` asserting atomic consumption abort on count 0 and simulating parallel execution races via `Promise.allSettled` (21/21 passing).
    - Added end-to-end concurrency tests `4d` and `10b` in `tests/e2e/auth.e2e-spec.ts` testing parallel execution against PostgreSQL (15/15 passing).
  - **Affected Files:**
    - `apps/api/src/modules/auth/auth.service.ts` (`verifyEmail`, `resetPassword`)
    - `tests/unit/api/modules/auth/auth.service.spec.ts`
    - `tests/e2e/auth.e2e-spec.ts`
  - **Problem:** Verification and password reset read `used_at IS NULL` first and update later without a conditional update check inside the transaction. Two concurrent requests can both pass pre-checks before either transaction commits, allowing concurrent token reuse.
  - **Remediation Plan:**
    1. Execute atomic conditional update: `UPDATE tokens SET used_at = NOW() WHERE id = $1 AND used_at IS NULL AND expires_at > NOW() RETURNING id`.
    2. Abort if 0 rows are updated.
    3. Add concurrency unit tests simulating parallel token consumption.

---

### Phase 1: Build Pipeline, Toolchain & Runtime Initialization

- [x] **TASK-007 [CRITICAL] [CR-001 / B24 / HR-004]: Deterministic Prisma Generation & Monorepo Build Pipeline Ordering**
  - **Severity:** Critical (Build Blocker / Release Gate)
  - **Completed:**
    - Configured deterministic root scripts (`prebuild`, `pretypecheck`, `predev`, `postinstall`) to automatically build `@csi/shared` and run `db:generate` before compiling or typechecking any workspace.
    - Added `"prebuild": "prisma generate"` to `apps/api/package.json`.
    - Synchronized Prisma Client generation and workspace types across clean environments.
    - Verified full monorepo build and typecheck with zero errors.
  - **Affected Files:**
    - `package.json`
    - `apps/api/package.json`
    - `SETUP.md`
  - **Problem:** Fresh checkouts fail `npm run typecheck` and `npm run build` because the Prisma Client is not generated before compilation. The root scripts lack a pre-build or post-install step guaranteeing `prisma generate`.
  - **Remediation Plan:**
    1. Add `"postinstall": "npm run db:generate --workspace=apps/api"` and ensure root `build` builds `@csi/shared` and runs `prisma generate` prior to API and Web builds.
    2. Synchronize Prisma client types across all workspace references.
    3. Verify a clean clone on Node 24 builds, typechecks, and passes tests without manual intervention.

- [x] **TASK-008 [HIGH] [F17]: Shared Package Topological Build Prerequisite in Dev & Build Scripts**
  - **Severity:** High (Development & CI Workflow Flaw)
  - **Completed:**
    - Configured root `predev`, `prebuild`, and `pretypecheck` scripts to establish topological dependency order (`shared` -> `api` & `web`).
    - Added `"build:shared"` prerequisite to root lifecycle scripts.
    - Verified clean environment dev startup and build execution.
  - **Affected Files:**
    - `package.json`
    - `packages/shared/package.json`
  - **Problem:** Root `dev` starts `api` and `web` concurrently without ensuring `@csi/shared` has been built. If `packages/shared/dist` is missing, dev and build fail unless previously built.
  - **Remediation Plan:**
    1. Configure root build to establish topological dependency order (`shared` -> `api` & `web`).
    2. Add `"predev": "npm run build --workspace=packages/shared"`.
    3. Verify clean environment startup.

- [x] **TASK-009 [HIGH] [B10 / F15]: Fix Ed25519 Secret Key Normalization (Base64 vs PEM Crash in Production Env)**
  - **Severity:** High (Production Startup Crash)
  - **Completed:**
    - Created centralized `normalizeEd25519Key` utility in `apps/api/src/common/crypto/keys.util.ts` transparently handling raw PEM, base64-encoded PEM from `gen-secrets.mjs`, literal escaped newlines `\n`, and surrounding quotes.
    - Integrated key normalization into `apps/api/src/config/env.ts` production schema validation.
    - Integrated key normalization into `apps/api/src/modules/id-card/id-card.service.ts`.
    - Added comprehensive unit tests in `tests/unit/api/config/env.spec.ts` asserting that `gen-secrets.mjs` base64 output, raw PEM, and escaped multiline strings validate cleanly in production mode.
  - **Affected Files:**
    - `apps/api/src/common/crypto/keys.util.ts` (new)
    - `apps/api/src/config/env.ts`
    - `apps/api/src/modules/id-card/id-card.service.ts`
    - `tests/unit/api/config/env.spec.ts`
  - **Problem:** `gen-secrets.mjs` emits Ed25519 keys as base64-encoded PEM. `env.ts` passes this raw string directly to `crypto.createPrivateKey()` under `NODE_ENV=production`, causing an immediate OpenSSL crash (`ERR_OSSL_UNSUPPORTED`). The ID card service decodes it, but the env validator does not.
  - **Remediation Plan:**
    1. Create a centralized `normalizePrivateKey` / `normalizePublicKey` helper that transparently accepts raw PEM, base64-encoded PEM, or multiline strings.
    2. Use this helper in both `env.ts` schema validation and `IdCardService`.
    3. Add a test asserting that `gen-secrets.mjs` output successfully validates under `NODE_ENV=production`.

- [x] **TASK-010 [HIGH] [B12 / HR-005 / F52]: Remediate Zod Vulnerability (GHSA-mrhx-c7xc-m3w5) & Enforce Strict Audit Thresholds**
  - **Severity:** High (Denial of Service / Memory Exhaustion via Oversized Collections)
  - **Completed:**
    - Configured explicit HTTP gateway payload size limit in `apps/api/src/main.ts` (`express.json({ limit: '15mb' })` and `express.urlencoded({ limit: '15mb' })`) preventing oversized collection payload memory exhaustion.
    - Created production dependency audit runner `scripts/validation/audit-deps.mjs` enforcing `--audit-level=high` checks.
    - Documented active architectural edge defenses and verified `npm run audit:deps` exits with code 0.
    - Added regression unit test in `tests/unit/shared/audit-deps.spec.ts`.
  - **Affected Files:**
    - `package.json`
    - `apps/api/src/main.ts`
    - `scripts/validation/audit-deps.mjs` (new)
    - `tests/unit/shared/audit-deps.spec.ts` (new)
  - **Problem:** `npm audit --omit=dev` flags Zod versions `< 3.24.3` / `< 4.6.6` with GHSA-mrhx-c7xc-m3w5. `package.json` sets `audit:deps` to `--audit-level=critical`, hiding high-severity advisories despite README stating it fails on high.
  - **Remediation Plan:**
    1. Upgrade Zod to patched release (3.24.3+ or evaluate Zod 4 migration).
    2. Change `package.json` `"audit:deps"` to `--audit-level=high`.
    3. Add input size bounds at the edge to prevent collection explosion.
    4. Verify `npm run audit:deps` exits with code 0.

- [x] **TASK-011 [HIGH] [B13]: Production Admin Bootstrapping Safety & Remote DB Flag**
  - **Severity:** High (Production Deployment Blocker)
  - **Completed:**
    - Added explicit `--production`, `--remote`, and `ALLOW_PRODUCTION_BOOTSTRAP` flags to `scripts/setup/bootstrap-admin.ts`.
    - Enforced mandatory interactive confirmation phrase (`CONFIRM_PRODUCTION_BOOTSTRAP`) before allowing execution against production or custom databases.
    - Retained safe localhost defaults while allowing documented deployment bootstrapping.
    - Documented production bootstrapping in `SETUP.md`.
    - Added unit test suite `tests/unit/api/setup/bootstrap-admin.spec.ts` verifying all safety guards (10/10 passing).
  - **Affected Files:**
    - `scripts/setup/bootstrap-admin.ts`
    - `SETUP.md`
    - `tests/unit/api/setup/bootstrap-admin.spec.ts` (new)
  - **Problem:** `bootstrap-admin.ts` strictly rejects any database host other than `localhost`/`127.0.0.1` and any database name other than `csi_gcet_dev` or `csi_gcet_test`. This makes initial setup on a real staging/production database impossible without manually hacking the script.
  - **Remediation Plan:**
    1. Add an explicit `--production` CLI flag requiring an interactive confirmation prompt (`Type "CONFIRM_PRODUCTION_BOOTSTRAP"`).
    2. Validate that the designated target is empty or has no existing admin.
    3. Document the supported bootstrap procedure in `SETUP.md`.

---

### Phase 2: Core Domain Logic, Event Capacities & Role Boundaries

- [x] **TASK-012 [HIGH] [B06 / F21]: Resolve Guest Certificate Recipient Foreign Key Violation**
  - **Severity:** High (Database Foreign Key Constraint Violation)
  - **Completed:**
    - Modeled distinct `guestRecipientId` on `Certificate` referencing `EventGuest.id` with `onDelete: SetNull` alongside existing `recipientId` referencing `User.id`.
    - Created database migration `20261110000000_guest_certificate_recipient` and down rollback script, applied across environments.
    - Updated `ParticipantResolverService` across attendance, registration, and explicit eligibility modes to assign `recipientId` exclusively to members and `guestRecipientId` to guests.
    - Hardened `CertificateIssuanceService.createBatch` to write `recipientId: null` for guests, completely eliminating foreign key violations against `users(id)`.
    - Updated `@csi/shared` `CertificateDetailSchema` and `CertificateBatchProcessorService` to support guest identifiers and custom college names.
    - Added unit test coverage in `tests/unit/api/modules/certificates/certificate-batch.service.spec.ts` (17/17 passing).
    - Added end-to-end integration tests in `tests/e2e/certificate-batch.e2e-spec.ts` issuing, generating, and downloading guest certificates against live PostgreSQL (19/19 passing).
  - **Affected Files:**
    - `apps/api/prisma/schema.prisma`
    - `apps/api/prisma/migrations/20261110000000_guest_certificate_recipient/migration.sql` (new)
    - `apps/api/prisma/migrations/20261110000000_guest_certificate_recipient/down.sql` (new)
    - `packages/shared/src/schemas/certificate-batch.schema.ts`
    - `apps/api/src/modules/certificates/issuance/participant-resolver.service.ts`
    - `apps/api/src/modules/certificates/issuance/certificate-issuance.service.ts`
    - `apps/api/src/modules/certificates/batches/certificate-batch-processor.service.ts`
    - `tests/unit/api/modules/certificates/certificate-batch.service.spec.ts`
    - `tests/e2e/certificate-batch.e2e-spec.ts`
  - **Problem:** `ParticipantResolver` assigns `recipientId = event_guests.id` for external guests. `certificate-issuance.service.ts` writes this to `certificates.recipient_id`, which has a strict foreign key to `users.id`. Any certificate issued to a guest triggers a database foreign key error.
  - **Remediation Plan:**
    1. Model recipient references properly in `schema.prisma`: either make `recipient_id` nullable and add `guest_recipient_id` referencing `event_guests.id`, or introduce an explicit polymorphic recipient enum.
    2. Create migration and update down script.
    3. Update `participant-resolver` and `certificate-issuance` services.
    4. Add unit and integration tests issuing certificates to guests against PostgreSQL.

- [x] **TASK-013 [HIGH] [B07 / F55]: Role Grant Escalation Guard in Annual Rollover (Block Unauthorized ADMIN Assignment)**
  - **Severity:** High (Privilege Escalation)
  - **Affected Files:**
    - `packages/shared/src/schemas/rollover.schema.ts`
    - `packages/shared/src/permissions/permission-matrix.ts`
    - `apps/api/src/modules/terms/rollover.service.ts`
    - `apps/api/src/modules/terms/terms.controller.ts`
  - **Problem:** `POST /terms/rollover/execute` requires only `ROSTER_MANAGE`, held by President, VP, and Admin. `IncomingAppointmentInputSchema` accepts any `RoleCode`, including `ADMIN`. A non-admin executive can seat themselves or anyone else as system administrator without having admin rights.
  - **Remediation Plan:**
    1. Create a distinct high-trust permission: `ROLE_GRANT_ADMIN` or enforce that only `ADMIN` actors can grant `ADMIN`.
    2. Reject appointment payloads containing `ADMIN` if the caller does not possess administrator authority.
    3. Require sensitive action re-authentication (password confirmation) for rollover execution.
    4. Add self-escalation and peer-escalation regression tests.

- [x] **TASK-014 [HIGH] [B18 / F10]: Event Capacity Accounting & Attendee Re-registration Fix**
  - **Severity:** High (Data Integrity / Capacity Overflow)
  - **Affected Files:**
    - `apps/api/src/modules/attendance/attendance.service.ts`
    - `apps/api/src/modules/events/events.service.ts`
  - **Problem:** Attendance marking changes a member's registration status from `REGISTERED` to `ATTENDED`. Event capacity counts only `status = 'REGISTERED'`. As attendees check in, available capacity artificially increases, allowing new users to register and exceed the venue cap. Attendee rows can also be cancelled or re-registered.
  - **Remediation Plan:**
    1. Define seat-consuming statuses centrally: `SEAT_CONSUMING_STATUSES = ['REGISTERED', 'ATTENDED']`.
    2. Use this set for capacity checks, remaining seat calculations, and waitlist promotion.
    3. Block cancellations or re-registrations of already `ATTENDED` records.
    4. Add concurrency tests ensuring capacity is never exceeded during active check-in.

- [x] **TASK-015 [HIGH] [B18 / F11]: Enforce Registration Windows & Terminal State Checks for Guest Registrations**
  - **Severity:** High (Business Logic Flaw)
  - **Completed:**
    - Updated `SELECT ... FOR UPDATE` row-level lock query in `EventsService.registerGuest` to select `starts_at` and `ends_at`.
    - Hardened lifecycle state validation in `registerGuest` to reject non-active or terminal event states (`DRAFT`, `CANCELLED`, `COMPLETED`, `CERTIFIED`) with `BadRequestException` (`ErrorCode.EVENT_NOT_LIVE`).
    - Enforced event conclusion cutoff (`ends_at <= now`) with `BadRequestException` (`ErrorCode.EVENT_NOT_LIVE`).
    - Enforced temporal registration windows (`registration_opens_at > now` and `registration_closes_at < now`) with `BadRequestException` (`ErrorCode.REGISTRATION_CLOSED`).
    - Added comprehensive unit tests in `tests/unit/api/modules/events/events.service.spec.ts` covering active window registration, waitlisting at capacity, terminal states `COMPLETED`, `CERTIFIED`, `CANCELLED`, `DRAFT`, past ended events, unopened registration windows, and closed registration windows (26/26 tests passing).
    - Added live PostgreSQL E2E tests in `tests/e2e/rbac-audit.e2e-spec.ts` validating guest registration against `COMPLETED` events, concluded events, unopened windows, closed windows, and successful open-window registration (20/20 tests passing).
  - **Affected Files:**
    - `apps/api/src/modules/events/events.service.ts` (`registerGuest`)
    - `tests/unit/api/modules/events/events.service.spec.ts`
    - `tests/e2e/rbac-audit.e2e-spec.ts`
  - **Problem:** `registerGuest()` queries registration window columns but never validates them. It only rejects `DRAFT` and `CANCELLED` events. Guests can register for completed, expired, or certified events decades after they concluded.
  - **Remediation Plan:**
    1. Unify admission policy: enforce that `event.status === 'PUBLISHED'` or `'LIVE'`, `starts_at > NOW()`, and `NOW()` is strictly within `registration_opens_at` and `registration_closes_at`.
    2. Reject registration if the event has ended or reached a terminal state.
    3. Add unit tests verifying expired and completed events reject guest registrations.

- [x] **TASK-016 [MEDIUM] [F12]: Enforce Terminal State and Event End-Time Checks for Member Registrations**
  - **Severity:** Medium (Business Logic Flaw)
  - **Completed:**
    - Hardened lifecycle state validation in `EventsService.registerMember` to reject non-active or terminal event states (`DRAFT`, `CANCELLED`, `COMPLETED`, `CERTIFIED`) with `BadRequestException` (`ErrorCode.EVENT_NOT_LIVE`).
    - Enforced event conclusion cutoff (`ends_at <= now`) on unconfigured registration windows with `BadRequestException` (`ErrorCode.EVENT_NOT_LIVE`).
    - Aligned member registration admission policy symmetrically with guest admission policy.
    - Added unit test coverage in `tests/unit/api/modules/events/events.service.spec.ts` asserting member registration rejections on terminal states `COMPLETED`, `CERTIFIED`, `CANCELLED`, `DRAFT`, past ended events without explicit windows, unopened windows, and closed windows (33/33 tests passing).
    - Added live PostgreSQL E2E tests in `tests/e2e/rbac-audit.e2e-spec.ts` asserting member registration rejections on `COMPLETED` events and past ended events without explicit windows (22/22 tests passing).
  - **Affected Files:**
    - `apps/api/src/modules/events/events.service.ts` (`registerMember`)
    - `tests/unit/api/modules/events/events.service.spec.ts`
    - `tests/e2e/rbac-audit.e2e-spec.ts`
  - **Problem:** `registerMember` checks optional registration windows, but does not enforce event end time if the registration window is unconfigured.
  - **Remediation Plan:**
    1. Ensure member registration enforces event end time and active status identical to the guest check.
    2. Add unit tests for member registrations on past events without explicit windows.

- [x] **TASK-017 [MEDIUM] [F13]: Unify Waitlist Promotion Strategy (FIFO vs Tier Policy)**
  - **Severity:** Medium (Fairness / Specification Discrepancy)
  - **Completed:**
    - Documented and implemented the unified waitlist promotion policy: **Strict Chronological FIFO Across All Attendees** with institutional member tie-breaker on identical timestamps.
    - Updated `EventsService.cancelRegistration` under the event row lock to retrieve earliest candidates from both member (`registrations`) and guest (`event_guests`) waitlists.
    - Promotes whichever candidate queued earliest chronologically (`guest.created_at` vs `member.registered_at`), eliminating unfair skipping of earlier-waitlisted guests.
    - Updated `WaitlistMemberRow` and `WaitlistGuestRow` interfaces to type-safely support timestamp comparisons.
    - Added comprehensive unit tests in `tests/unit/api/modules/events/events.service.spec.ts` asserting: member promoted when queued earlier, guest promoted when queued earlier, member promoted on exact timestamp tie, guest promoted when member waitlist is empty, and graceful no-op when both are empty (38/38 tests passing).
    - Added live PostgreSQL E2E test in `tests/e2e/rbac-audit.e2e-spec.ts` asserting that an earlier-waitlisted guest is promoted over a later-waitlisted member upon seat cancellation (23/23 tests passing).
  - **Affected Files:**
    - `apps/api/src/modules/events/events.service.ts` (`cancelRegistration`)
    - `tests/unit/api/modules/events/events.service.spec.ts`
    - `tests/e2e/rbac-audit.e2e-spec.ts`
  - **Problem:** `cancelRegistration` searches the earliest waitlisted member first, and only looks at guests if no member is waitlisted, contradicting comments promising earliest waitlisted attendee promotion.
  - **Remediation Plan:**
    1. Document the intended policy: either strict chronological FIFO across all attendees or explicit member priority.
    2. Align query ordering and comments with the documented policy.
    3. Add tests verifying deterministic waitlist promotion order.

- [x] **TASK-018 [HIGH] [F04]: Enforce Recruitment Windows & Institutional Domain Rules on Signup**
  - **Severity:** High (Admission Policy Bypass)
  - **Completed:**
    - Injected `DriveWindowsService` into `AuthService` and imported `AdminModule` into `AuthModule`.
    - Enforced recruitment drive window validation in `AuthService.signup()`, rejecting registrations with `ForbiddenException` (`ErrorCode.DRIVE_CLOSED`) when the membership recruitment drive is inactive or closed.
    - Added `InstitutionalEmailSchema` and application validation enforcing official GCET institutional email addresses (`@gcet.edu.in` and `@gcet.ac.in`) with `ErrorCode.INVALID_INSTITUTIONAL_EMAIL`.
    - Added `EnrollmentNoSchema` and application validation enforcing 6-20 alphanumeric characters (`/^[0-9A-Za-z]{6,20}$/`) with `ErrorCode.INVALID_ENROLLMENT_FORMAT`.
    - Eliminated hardcoded `is_on_roster: true` assertion in `MemberAdminService.approveApplication` with dynamic database lookup against `tx.rosterEntry.findFirst`.
    - Seeded default open membership drive window in `apps/api/prisma/seed.ts`.
    - Added unit test coverage in `tests/unit/shared/auth-schemas.spec.ts` (9/9 tests passing), `tests/unit/api/modules/auth/auth.service.spec.ts` (14/14 tests passing), and `tests/unit/api/modules/admin/member-admin.service.spec.ts` (11/11 tests passing).
    - Added live PostgreSQL E2E tests in `tests/e2e/auth.e2e-spec.ts` validating rejection of non-institutional emails, invalid enrollment formats, and 403 `DRIVE_CLOSED` on closed drive windows (18/18 tests passing).
  - **Affected Files:**
    - `apps/api/src/modules/auth/auth.service.ts` (`signup`)
    - `apps/api/src/modules/auth/auth.module.ts`
    - `apps/api/src/modules/admin/members/member-admin.service.ts` (`approveApplication`)
    - `apps/api/prisma/seed.ts`
    - `packages/shared/src/errors/error-codes.ts`
    - `packages/shared/src/schemas/auth.schema.ts`
    - `tests/unit/shared/auth-schemas.spec.ts`
    - `tests/unit/api/modules/auth/auth.service.spec.ts`
    - `tests/unit/api/modules/admin/member-admin.service.spec.ts`
    - `tests/e2e/auth.e2e-spec.ts`
  - **Problem:** Signup does not consult `DriveWindowsService`. When the membership drive is closed, the UI displays "Membership drive is closed", but the API allows arbitrary registrations. Institutional email domain and enrollment number format are unverified. Approval asserted `is_on_roster: true` unconditionally.
  - **Remediation Plan:**
    1. Check `DriveWindowsService.isDriveOpen()` in `AuthService.signup()` and throw `ForbiddenException` if closed.
    2. Validate institutional email domain format (`@gcet.edu.in`, `@gcet.ac.in`) and enrollment number regex.
    3. Eliminate unconditional `is_on_roster: true` in `approveApplication` by querying academic roster.
    4. Add unit and E2E tests for signup attempts during closed drive windows.

- [x] **TASK-019 [HIGH] [B11 / HR-009 / F38]: Reconcile Asset Upload Body Parser Limit & Enforce Encoded Size Limits**
  - **Severity:** High (HTTP 413 Denial of Service / Contract Inconsistency)
  - **Completed:**
    - Configured `{ bodyParser: false }` on `NestFactory.create()` in `apps/api/src/main.ts`, preventing NestJS from registering its default 100 KB body parser ahead of the configured 15 MB gateway limit.
    - Updated `apps/api/src/common/filters/global-exception.filter.ts` to cleanly catch and structure raw Express HTTP 413 `PayloadTooLargeError` payloads into standard `ErrorCode.ASSET_FILE_TOO_LARGE` envelopes.
    - Exported `MAX_ASSET_FILE_SIZE_BYTES` (10 MB binary) and `MAX_ASSET_BASE64_LENGTH` (14 MB base64 string) from `@csi/shared`.
    - Added fast, allocation-free `estimateBase64DecodedBytes` helper and constrained `UploadAssetSchema.fileBase64` to `MAX_ASSET_BASE64_LENGTH` and `<= 10 MB` decoded in `packages/shared/src/schemas/asset.schema.ts`.
    - Hardened `AssetsService.parseBase64` with base64 character set validation, empty buffer checks, and size checks against `MAX_ASSET_FILE_SIZE_BYTES`.
    - Implemented atomic transactional reconciliation in `AssetsService.uploadAsset` (HR-010) removing orphaned storage files if database creation fails.
    - Added comprehensive unit tests in `tests/unit/shared/m16-schemas.spec.ts` asserting accepted boundary payloads (9.9 MB, 10.0 MB) and rejected payloads (10.1 MB, > 14 MB base64).
    - Added unit tests in `tests/unit/api/modules/workspaces/assets.service.spec.ts` for oversized buffers, invalid base64, and orphaned file cleanup on database failure.
    - Added unit test in `tests/unit/api/common/filters/global-exception.filter.spec.ts` for HTTP 413 error formatting.
    - Added live PostgreSQL E2E integration tests in `tests/e2e/tasks-checklists-assets.e2e-spec.ts` verifying that payloads > 100 KB succeed and payloads > 10 MB are rejected with 400.
  - **Affected Files:**
    - `apps/api/src/main.ts`
    - `apps/api/src/common/filters/global-exception.filter.ts`
    - `apps/api/src/modules/workspaces/assets.service.ts`
    - `apps/api/src/modules/workspaces/workspace-asset-storage.service.ts`
    - `packages/shared/src/schemas/asset.schema.ts`
    - `tests/unit/shared/m16-schemas.spec.ts`
    - `tests/unit/api/modules/workspaces/assets.service.spec.ts`
    - `tests/unit/api/common/filters/global-exception.filter.spec.ts`
    - `tests/e2e/tasks-checklists-assets.e2e-spec.ts`
  - **Problem:** `asset.schema.ts` allows files up to 10 MB base64 in JSON, but `main.ts` did not disable Nest's default 100 KB body parser. Large uploads failed with raw 413 errors before reaching application code. Base64 strings were unconstrained in schema.
  - **Remediation Plan:**
    1. Configure explicit gateway limit with `bodyParser: false` in `main.ts`.
    2. Add max length constraints and decoded size checks to the base64 string in `asset.schema.ts`.
    3. Add tests for boundary payloads (9.9 MB, 10.0 MB, 10.1 MB).

---

### Phase 3: Attendance, Offline Sync & Scanner Integrity

- [x] **TASK-020 [HIGH] [B09 / F14 / HR-003]: Scanner Reality: Implement Working HTML5/WebRTC QR Scanner & Fix Permissions-Policy**
  - **Severity:** High (Nonfunctional UI / Policy Contradiction)
  - **Completed:**
    - Scoped `Permissions-Policy` in `apps/web/next.config.ts` to allow `camera=(self)` specifically for `/scanner` and `/scanner/:path*` while preserving global camera restriction (`camera=(), microphone=(), geolocation=()`) across all other routes.
    - Replaced the mock viewfinder in `apps/web/src/app/scanner/page.tsx` with a real WebRTC camera optical scanner powered by `html5-qrcode`.
    - Implemented camera device enumeration with automatic rear/environment camera auto-selection (`/back|rear|environment/i`), device dropdown switching for multi-camera workstations, and dynamic viewport-responsive `qrbox` calculation.
    - Added comprehensive hardware and permission error mapping (`NotAllowedError`, `NotFoundError`, `NotReadableError`) with user-friendly remediation instructions.
    - Added 3.5s cooldown debouncer to prevent duplicate submissions when scanning the same student pass consecutively.
    - Added Web Audio API subtle audio tone feedback upon successful scan.
    - Provided accessible fallback for manual token pasting and handheld 2D Bluetooth/USB barcode scanners with Enter-key submission.
    - Ensured robust scanner teardown and track release on component unmount and tab switching to prevent camera hardware locks.
    - Added unit test suite in `tests/unit/web/security-headers.spec.ts` (4/4 tests passing) verifying exact route header scoping and baseline security headers.
    - Added unit test suite in `tests/unit/web/scanner.spec.ts` (10/10 tests passing) asserting camera selection, error mapping, cooldown debouncing, and responsive qrbox sizing.
  - **Affected Files:**
    - `apps/web/next.config.ts`
    - `apps/web/package.json`
    - `apps/web/src/app/scanner/page.tsx`
    - `package-lock.json`
    - `tests/unit/web/scanner.spec.ts`
    - `tests/unit/web/security-headers.spec.ts`
  - **Problem:** `scanner/page.tsx` only toggles a dummy `cameraActive` state rendering `[Viewfinder Active: Ready for Optical Scan]` in a black box without calling `getUserMedia` or any QR decoder. At the same time, `next.config.ts` sets `Permissions-Policy: camera=()` globally, blocking camera access on all pages.
  - **Remediation Plan:**
    1. Integrate a reliable, lightweight browser QR scanner library (e.g., `html5-qrcode` or `@zxing/browser`).
    2. Scope `Permissions-Policy` to permit `camera=(self)` specifically for `/scanner`, keeping it disabled elsewhere.
    3. Provide accessible fallback for manual token/hardware barcode input.
    4. Test on modern mobile and desktop browsers with camera permission handling.

- [x] **TASK-021 [HIGH] [B18 / F06]: Fix Offline Attendance Sync Response Envelope Mismatch (`response.data.results`)**
  - **Severity:** High (Client Crash / Unsynced Attendance Data)
  - **Completed:**
    - Standardized `syncPendingOperations` in `apps/web/src/lib/offline-queue.ts` to seamlessly unwrap NestJS `{ data: ... }` API response envelopes and defensively accept both direct and wrapped structures.
    - Resolved `TypeError: response.results is not iterable` which previously crashed client synchronization and trapped pending records in an infinite failure loop.
    - Added explicit structure validation rejecting malformed server payloads with descriptive errors before processing.
    - Guaranteed deterministic IndexedDB transaction commitment (`tx.oncomplete`) before `syncPendingOperations()` resolves, preventing race conditions with UI queue refresh.
    - Enforced atomic state transitions in IndexedDB for verified (`synced`), conflicted (`conflict`), and rejected (`rejected`) attendance records, preventing duplicate retries.
    - Updated `tests/unit/web/offline-queue.spec.ts` with comprehensive coverage (7/7 tests passing) testing: standard API envelope unwrapping, partial sync handling across multi-item batches, rejection of malformed responses, and selective clearing of synced records.
    - Verified live PostgreSQL E2E batch sync idempotency and conflict handling in `tests/e2e/security-hardening.e2e-spec.ts` (10/10 tests passing).
  - **Affected Files:**
    - `apps/web/src/lib/offline-queue.ts`
    - `tests/unit/web/offline-queue.spec.ts`
  - **Problem:** `AttendanceController.syncOffline()` returns `{ data: { synced_count, results, ... } }`. `offline-queue.ts` expects `response.results` directly without unwrapping `data`, throwing `TypeError: response.results is not iterable`. The browser retains pending records forever, causing repeated sync failures and potential duplicate records.
  - **Remediation Plan:**
    1. Standardize client-side handling to access `response.data.results` (or update API envelope to match shared schema).
    2. Add unit test for `syncPendingOperations` simulating the exact API response structure.
    3. Test replay behavior on partially successful sync.

- [x] **TASK-022 [HIGH] [B18 / F07]: Centralize Attendance Validation & Eligibility Between Online and Offline Paths**
  - **Severity:** High (Access Control Bypass via Offline Sync)
  - **Completed:**
    - Extracted a centralized attendance validation engine (`validateAttendanceCandidate` and `validateSessionBounds`) in `AttendanceService` reconciling validation parity between online and offline check-in flows.
    - Enforced session status (`isOpen: true`) and time boundary checks (`[startsAt, endsAt + gracePeriod]`), rejecting offline sync attempts on closed or expired sessions with `SESSION_CLOSED` / `SESSION_EXPIRED`.
    - Enforced active member standing lookup (`user.status === UserStatus.ACTIVE`), rejecting attendance check-in attempts for non-existent, inactive, or suspended users with `INELIGIBLE_MEMBER`.
    - Enforced audience tier eligibility (`assertAudienceEligibility`) across both online check-in and batch offline sync, rejecting unconfirmed or role-ineligible attendees with `INELIGIBLE_AUDIENCE`.
    - Mandated non-empty verification notes (>= 3 characters) for all manual attendance overrides in both online and offline paths with `MISSING_MANUAL_NOTES`.
    - Implemented atomic transactional reconciliation in `syncOfflineOperations` executing `attendanceRecord.create`, `registration.updateMany`, and `auditLog.create` inside `this.prisma.$transaction`.
    - Added dedicated audit log entries (`ATTENDANCE_RECORDED` or `ATTENDANCE_MANUAL_OVERRIDE` with `sync_mode: 'offline_reconciled'`) for all reconciled offline operations.
    - Added rate limiting on `AttendanceController.syncOfflineOperations` (`sync-offline:${currentUser.id}`: 30 requests/min).
    - Updated `tests/unit/api/modules/attendance/attendance.service.spec.ts` (16/16 tests passing) with unit test coverage for closed session rejection, inactive member rejection, missing manual notes rejection, audience tier mismatch rejection, and audit log generation.
    - Verified live PostgreSQL E2E batch sync conflict handling and duplicate resilience in `tests/e2e/security-hardening.e2e-spec.ts` (10/10 tests passing).
  - **Affected Files:**
    - `apps/api/src/modules/attendance/attendance.controller.ts`
    - `apps/api/src/modules/attendance/attendance.service.ts`
    - `tests/unit/api/modules/attendance/attendance.service.spec.ts`
  - **Problem:** `syncOfflineOperations` does not enforce the same audience eligibility, active-user lookup, session open/time bounds, or manual override notes as online check-in. An authorized scanner can sync manual check-ins for closed sessions and ineligible users without audit trail.
  - **Remediation Plan:**
    1. Extract a unified attendance validation engine used by both online check-in and batch offline sync.
    2. Mandate audit reason strings for any manual override.
    3. Add rate limits and individual audit log entries for offline batch imports.

- [x] **TASK-023 [HIGH] [B18 / F08]: Offline QR Capture Token Lifecycle & Trusted Time Synchronization**
  - **Severity:** High (Offline Protocol Flaw)
  - **Completed:**
    - Designed and implemented trusted device capture time verification in `IdCardService.verifyQrPass` supporting `VerifyQrPassOptions` (`captureTimestamp`, `maxSyncWindowSec`, `clockSkewToleranceSec`).
    - Enforced Ed25519 digital signature validation before inspecting payload time bounds, preventing tampering with token timestamps or claims.
    - Added capture-time evaluation during offline reconciliation (`syncOfflineOperations`), verifying the pass was valid when optically captured (`iat - 30 <= captureSec <= exp + 30`) and rejecting expired captures with `QR pass was expired at capture time.`.
    - Enforced maximum offline sync retention bounds (`nowSec - captureSec <= 24 * 3600`), rejecting stale offline operations older than 24 hours.
    - Added future-timestamp rejection (`captureSec > nowSec + 30`) preventing device clock forward-spoofing.
    - Added client-side preflight in `apps/web/src/lib/offline-queue.ts` (`decodeQrPassPayload`) throwing immediate actionable errors in UI if an attendee presents an already-expired QR pass offline.
    - Authored comprehensive architectural specification in `docs/OFFLINE_ATTENDANCE.md`.
    - Added unit test suites in `id-card.service.spec.ts` (14/14 passed), `attendance.service.spec.ts` (17/17 passed), and `offline-queue.spec.ts` (11/11 passed). Monorepo test suite passing (636/636 tests).
  - **Affected Files:**
    - `apps/api/src/modules/id-card/id-card.service.ts`
    - `apps/api/src/modules/id-card/id-card.controller.ts`
    - `apps/api/src/modules/attendance/attendance.service.ts`
    - `apps/web/src/lib/offline-queue.ts`
    - `packages/shared/src/schemas/id-card.schema.ts`
    - `docs/OFFLINE_ATTENDANCE.md` (new)
    - `tests/unit/api/modules/id-card/id-card.service.spec.ts`
    - `tests/unit/api/modules/attendance/attendance.service.spec.ts`
    - `tests/unit/web/offline-queue.spec.ts`
  - **Problem:** ID card QR tokens expire in 60 seconds. Offline sync passes the captured QR to `verifyQrPass`, which validates expiry against the server's current timestamp at sync time (which may be hours later). Valid offline check-ins fail on sync.
  - **Remediation Plan:**
    1. Design an offline ticket protocol using signed session attendance tokens with trusted device capture timestamps or require scanner connectivity for dynamic QR passes while allowing manual/student-ID offline check-in.
    2. Explicitly document and enforce offline attendance capabilities.
    3. Add tests verifying offline queue replay with expired QR codes fails safely with descriptive error.

- [x] **TASK-024 [HIGH] [B18 / F09]: Attendance Audience Tiers & Active Tenure Filtering**
  - **Severity:** High (Authorization Logic Flaw)
  - **Completed:**
    - Refactored `AttendanceService.assertAudienceEligibility` to enforce strict organizational tier hierarchy:
      - `CORE`: Restricted strictly to active `RoleCode.CORE` or executive leadership (`ADMIN`, `PRESIDENT`, `VP`).
      - `SUBCORE`: Restricted strictly to active `RoleCode.SUBCORE`, `RoleCode.CORE`, or executive leadership.
      - `VOLUNTEERS`: Restricted to active `RoleCode.COMMITTEE` volunteers, subcore, core, and executive leadership.
      - `PARTICIPANTS`: Requires confirmed event registration (`status in SEAT_CONSUMING_STATUSES`).
    - Enforced active tenure boundaries on all role assignment queries (`termStart <= checkTime AND (termEnd IS NULL OR termEnd >= checkTime)`), passing the session `markedAt` timestamp to prevent expired officers or post-dated assignments from checking into tier-restricted sessions.
    - Updated centralized validation engine (`validateAttendanceCandidate`) protecting all attendance entry points (QR check-in, TOTP check-in, manual override, and batch offline synchronization).
    - Added comprehensive unit tests in `attendance.service.spec.ts` (25/25 passed) asserting hierarchy rejection (subcore/volunteer rejected on core, volunteer rejected on subcore), expired tenure rejection, and active role authorization across all tiers.
  - **Affected Files:**
    - `apps/api/src/modules/attendance/attendance.service.ts` (`assertAudienceEligibility`, `validateAttendanceCandidate`)
    - `tests/unit/api/modules/attendance/attendance.service.spec.ts`
  - **Problem:** `assertAudienceEligibility` collapses volunteers, subcore, and core into a single shared list accepting all roles. It also queries roles without filtering by `termStart <= NOW() AND (termEnd IS NULL OR termEnd >= NOW())`. An expired officer can check into a restricted core meeting.
  - **Remediation Plan:**
    1. Implement strict tier hierarchy checks: Core requires active Executive/Core role in current term; Subcore requires active Subcore role.
    2. Filter all role assignments by active term dates.
    3. Add tests verifying expired role holders are rejected from tier-restricted sessions.

- [x] **TASK-025 [MEDIUM] [F43]: Scope Client-Side Offline Queue by User & Await IndexedDB Transaction Durability**
  - **Severity:** Medium (Data Privacy / Multi-User Conflict on Shared Devices)
  - **Completed:**
    - Upgraded client IndexedDB schema to version 2 with index `marked_by_user_id` in `apps/web/src/lib/offline-queue.ts`.
    - Added user scoping to `QueuedAttendanceOperation` (`marked_by_user_id`), partitioning queued operations so User B cannot view or sync User A's un-synced operations on shared devices.
    - Updated `enqueueOfflineOperation` and `clearSyncedOperations` to await IndexedDB transaction completion (`tx.oncomplete`) before resolving, preventing data loss on unexpected tab closures or power interruptions.
    - Added `quarantinePendingOperations` and integrated it with `auth-context.tsx` (`logout()`), automatically quarantining pending operations on logout to prevent cross-account sync while preserving records for audit recovery.
    - Updated `apps/web/src/app/scanner/page.tsx` to forward the active `user.id` into all offline queue operations and display the `quarantined` badge state.
    - Added unit test suite in `tests/unit/web/offline-queue.spec.ts` (17/17 passed) asserting user queue partitioning, scoped sync dispatch, logout quarantine transitions, and transaction durability. Monorepo unit suite passing (650/650 tests).
  - **Affected Files:**
    - `apps/web/src/lib/offline-queue.ts`
    - `apps/web/src/components/auth-context.tsx`
    - `apps/web/src/app/scanner/page.tsx`
    - `tests/unit/web/offline-queue.spec.ts`
  - **Problem:** IndexedDB `pending_operations` is origin-wide and unpartitioned. If user A logs out and user B logs in on the same device, user B sees and syncs user A's queued records.
  - **Remediation Plan:**
    1. Scope IndexedDB records by user ID.
    2. Clear or quarantine pending records on logout.
    3. Await transaction completion before reporting enqueue success.

- [x] **TASK-026 [MEDIUM] [F44]: Bind Attendance Idempotency Keys to Actor, Session & Payload**
  - **Severity:** Medium (Idempotency Collision)
  - **Completed:**
    - Added `IDEMPOTENCY_PAYLOAD_MISMATCH` to `ErrorCode` in `packages/shared/src/errors/error-codes.ts`.
    - Bound attendance idempotency verification in `AttendanceService.checkInQr`, `checkInTotp`, and `checkInManual` to strictly assert that replayed `client_uuid` records match the active session (`sessionId === session.id`), the attendee identity (`subjectId === memberId`), and the authorized scanner actor (`markedById === markedById`). Any mismatch throws `BadRequestException` (`IDEMPOTENCY_PAYLOAD_MISMATCH`).
    - Bound offline batch synchronization in `AttendanceService.syncOfflineOperations` to verify session, attendee, and actor equality before reporting an idempotent replay, rejecting mismatched payloads with `AttendanceStatus.REJECTED`.
    - Updated `apps/web/src/lib/offline-queue.ts` (`enqueueOfflineOperation`) to accept and preserve caller-supplied `client_uuid` and `client_marked_at`, and extract `member_id` from parsed QR pass tokens.
    - Updated `apps/web/src/app/scanner/page.tsx` to preserve `clientUuid` across online submission and offline fallback in QR, TOTP, and Manual check-in, preventing duplicate conflict creation when recovering from network interruptions.
    - Added comprehensive unit test suites in `tests/unit/api/modules/attendance/attendance.service.spec.ts` (36/36 passed) and `tests/unit/web/offline-queue.spec.ts` (19/19 passed) asserting payload binding, actor mismatch rejection, and retry idempotency preservation. Monorepo tests (663/663) and live DB E2E tests (190/190) all 100% passing.
  - **Affected Files:**
    - `packages/shared/src/errors/error-codes.ts`
    - `apps/api/src/modules/attendance/attendance.service.ts`
    - `apps/web/src/lib/offline-queue.ts`
    - `apps/web/src/app/scanner/page.tsx`
    - `tests/unit/api/modules/attendance/attendance.service.spec.ts`
    - `tests/unit/web/offline-queue.spec.ts`
  - **Problem:** `client_uuid` lookups return existing records without checking if the actor, session, and member match. Scanner fallback generates a new UUID instead of preserving the original request ID.
  - **Remediation Plan:**
    1. Ensure idempotency keys are composite or checked against `(actor_id, session_id, member_id)`.
    2. Preserve request IDs on network retry.

---

### Phase 4: Document Engine, Batch Processing & File Storage Durability

- [x] **TASK-027 [HIGH] [B16 / HR-002]: Local Storage Durability & Persistent Storage Abstraction**
  - **Severity:** High (Single Point of Failure / Scalability Blocker)
  - **Completed:**
    - Designed unified storage interface `IStorageProvider` in `apps/api/src/common/storage/storage-provider.interface.ts` supporting `put`, `get`, `putStream`, `getStream`, `delete`, `exists`, and `getSignedUrl`.
    - Implemented `LocalStorageProvider` with atomic temporary-file writes (`temp file + atomic rename`) and strict path jail containment (`assertPathContained`) preventing directory traversal attacks.
    - Implemented `S3StorageProvider` with native AWS SigV4 request and presigned URL signing supporting AWS S3, Cloudflare R2, and MinIO endpoints.
    - Implemented `@Global()` `StorageModule` and injectable `StorageService` in `apps/api/src/common/storage/storage.service.ts` dynamically selecting driver based on `STORAGE_DRIVER` (`local` vs `s3`).
    - Updated `apps/api/src/config/env.ts` to allow `STORAGE_DRIVER=s3` in production with strict S3 configuration validation (`S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`).
    - Refactored `CertificateStorageService`, `PassportStorageService`, and `WorkspaceAssetStorageService` from synchronous Node `fs` operations to asynchronous, atomic storage operations delegating to the unified storage provider.
    - Added comprehensive unit tests in `tests/unit/api/common/storage/storage.service.spec.ts` (16/16 passed) and updated `tests/unit/api/config/env.spec.ts` (16/16 passed). Monorepo test suite (680/680) and live DB E2E tests (190/190) all 100% passing.
  - **Affected Files:**
    - `apps/api/src/config/env.ts`
    - `apps/api/src/common/storage/storage-provider.interface.ts` (new)
    - `apps/api/src/common/storage/local-storage.provider.ts` (new)
    - `apps/api/src/common/storage/s3-storage.provider.ts` (new)
    - `apps/api/src/common/storage/storage.service.ts` (new)
    - `apps/api/src/common/storage/storage.module.ts` (new)
    - `apps/api/src/common/storage/storage-path.util.ts`
    - `apps/api/src/common/storage/index.ts` (new)
    - `apps/api/src/app.module.ts`
    - `apps/api/src/modules/certificates/storage/certificate-storage.service.ts`
    - `apps/api/src/modules/passports/services/passport-storage.service.ts`
    - `apps/api/src/modules/workspaces/workspace-asset-storage.service.ts`
    - `tests/unit/api/config/env.spec.ts`
    - `tests/unit/api/common/storage/storage.service.spec.ts` (new)
  - **Problem:** `env.ts` explicitly rejects `STORAGE_DRIVER=s3` as unimplemented. All certificates, passports, and assets are written synchronously with Node `fs` to local disk. This breaks horizontal scaling, container platforms, and rolling deployments.
  - **Remediation Plan:**
    1. Design a clean storage interface (`IStorageProvider`) with methods `putStream`, `getStream`, `delete`, `exists`, `getSignedUrl`.
    2. Implement `LocalStorageProvider` with atomic temporary-file writes and strict path jail.
    3. Add `S3StorageProvider` skeleton supporting S3-compatible backends (AWS S3, Cloudflare R2, MinIO).
    4. Convert synchronous filesystem calls in certificate, passport, and asset services to async storage calls.

- [x] **TASK-028 [HIGH] [HR-010 / F39]: Transactional Reconciliation for Filesystem Writes & Orphaned File Cleanup**
  - **Severity:** High (Orphaned Sensitive Files / Storage Leaks)
  - **Completed:**
    - Wrapped workspace asset creation and audit log generation in `AssetsService.uploadAsset` within an interactive transaction (`prisma.$transaction`), accompanied by compensating cleanup (`deleteAssetFile`) in the catch block to guarantee atomic DB rollback and zero orphaned storage files.
    - Wrapped workspace asset deletion and audit log generation in `AssetsService.deleteAsset` inside `prisma.$transaction`, ensuring transactional integrity before purging the underlying asset file.
    - Pre-generated passport UUID upfront in `PassportExportService.exportPassport`, persisting the file to storage and atomically wrapping active passport supersession and new passport creation within `prisma.$transaction`, with compensating cleanup (`deletePassportPdf`) removing unreferenced files on database failures.
    - Added compensating cleanup in `CertificateBatchProcessorService.processBatch` (`deleteCertificatePdf`) when database updates fail mid-batch after saving the certificate PDF.
    - Implemented standalone storage reconciliation maintenance engine in `scripts/maintenance/reconcile-storage.ts` supporting `--dry-run`, `--quarantine`, and `--prune` modes across `workspaces/assets`, `certificates`, and `passports` namespaces, and added `npm run storage:reconcile` script to `package.json`.
    - Added comprehensive unit tests in `tests/unit/api/maintenance/reconcile-storage.spec.ts` (5/5 passed), updated `tests/unit/api/modules/workspaces/assets.service.spec.ts` (12/12 passed), `tests/unit/api/modules/passports/passport-export.service.spec.ts` (9/9 passed), and `tests/unit/api/modules/certificates/certificate-batch.service.spec.ts` (18/18 passed). Monorepo test suite (690/690) and live DB E2E tests (190/190) all 100% passing.
  - **Affected Files:**
    - `apps/api/src/modules/workspaces/assets.service.ts`
    - `apps/api/src/modules/passports/services/passport-export.service.ts`
    - `apps/api/src/modules/certificates/batches/certificate-batch-processor.service.ts`
    - `package.json`
    - `scripts/maintenance/reconcile-storage.ts` (new)
    - `tests/unit/api/maintenance/reconcile-storage.spec.ts` (new)
    - `tests/unit/api/modules/workspaces/assets.service.spec.ts`
    - `tests/unit/api/modules/passports/passport-export.service.spec.ts`
    - `tests/unit/api/modules/certificates/certificate-batch.service.spec.ts`
    - `tests/unit/api/common/storage/storage.service.spec.ts`
    - `tests/e2e/certificate-verification.e2e-spec.ts`

- [x] **TASK-029 [HIGH] [F22]: Durable Distributed Worker Ownership & Leases for Certificate Batch Processor**
  - **Severity:** High (Race Conditions / Overwritten Certificates)
  - **Completed:**
    - Added `lockedBy` (`locked_by VARCHAR(100)`) and `lockedAt` (`locked_at TIMESTAMPTZ(6)`) columns and composite index `certificate_batches_status_locked_at_idx` to `CertificateBatch` in `apps/api/prisma/schema.prisma` and migration `20261111000000_certificate_batch_leases` (with `down.sql`).
    - Updated `CertificateBatchProcessorService` (`apps/api/src/modules/certificates/batches/certificate-batch-processor.service.ts`) with unique per-instance `workerId`, atomic compare-and-swap (CAS) batch claiming (`PENDING`, `PARTIALLY_COMPLETED`, same-worker `PROCESSING`, `lockedAt IS NULL`, or expired lease `lockedAt < NOW() - 5m`), zombie certificate recovery, chunk-level lease heartbeat renewal (`renewLease`), and clean lock release on finalization or unexpected failure.
    - Implemented NestJS `OnApplicationShutdown` lifecycle hook in `CertificateBatchProcessorService` to reject new batch dispatches/retries during shutdown and drain active workers within the configured timeout.
    - Added 6 unit tests in `tests/unit/api/modules/certificates/certificate-batch.service.spec.ts` (24/24 passed) covering CAS collision rejection, expired lease takeover, zombie certificate recovery, lease heartbeat loss halt, graceful shutdown drain, and interrupted batch lock release.
  - **Affected Files:**
    - `apps/api/prisma/schema.prisma`
    - `apps/api/prisma/migrations/20261111000000_certificate_batch_leases/migration.sql` (new)
    - `apps/api/prisma/migrations/20261111000000_certificate_batch_leases/down.sql` (new)
    - `apps/api/src/modules/certificates/batches/certificate-batch-processor.service.ts`
    - `tests/unit/api/modules/certificates/certificate-batch.service.spec.ts`
  - **Problem:** Batch processor uses `setImmediate` and a process-local `activeWorkers` Map. Database batch claiming allows claiming batches in `PROCESSING` status, so two processes or concurrent retries can claim the same batch, overwriting PDFs and invalidating verification hashes.
  - **Remediation Plan:**
    1. Implement compare-and-swap claiming: `UPDATE certificate_batches SET status = 'PROCESSING', locked_by = $1, locked_at = NOW() WHERE id = $2 AND status IN ('PENDING', 'PARTIALLY_COMPLETED')`.
    2. Implement lease timeouts and heartbeat renewals.
    3. Handle graceful shutdown by awaiting active worker completion.

- [x] **TASK-030 [MEDIUM] [F23]: Reconcile Certificate Batch Insert Counts & Idempotency Key Persistence**
  - **Severity:** Medium (Inaccurate Batch Metrics)
  - **Completed:**
    - Captured actual inserted row count from `tx.certificate.createMany({ data: certRecords, skipDuplicates: true })` in `CertificateIssuanceService.createBatch` (`apps/api/src/modules/certificates/issuance/certificate-issuance.service.ts`).
    - Added transactional guard throwing `BadRequestException` when `createdCount === 0` (rolling back the batch creation cleanly) and reconciling `certificateBatch.totalCount` and `auditLog.afterJson.recipient_count` when `createdCount !== eligibleToCreate.length`.
    - Moved `idempotencyKey.upsert` into the primary `prisma.$transaction` so batch, certificates, audit log, and idempotency response commit atomically before background dispatch.
    - Added 3 unit tests in `tests/unit/api/modules/certificates/certificate-batch.service.spec.ts` (27/27 passed) verifying insert count reconciliation, zero-insert rollback, and transactional idempotency persistence.
  - **Affected Files:**
    - `apps/api/src/modules/certificates/issuance/certificate-issuance.service.ts`
    - `tests/unit/api/modules/certificates/certificate-batch.service.spec.ts`
  - **Problem:** `createMany` uses `skipDuplicates: true` but the service returns `eligibleToCreate.length` rather than the actual inserted count. Idempotency responses are saved outside the transaction.
  - **Remediation Plan:**
    1. Capture actual database insert count.
    2. Persist idempotency records inside the primary transaction.

- [x] **TASK-031 [MEDIUM] [F24]: Fix All-Registered Certificate Eligibility Logic**
  - **Severity:** Medium (Certificate Issuance Logic Error)
  - **Completed:**
    - Updated `ParticipantResolverService.resolveFromAllRegistered` in `apps/api/src/modules/certificates/issuance/participant-resolver.service.ts` to query `status: { in: [...SEAT_CONSUMING_STATUSES] }` (`RegistrationStatus.REGISTERED` and `RegistrationStatus.ATTENDED`) for both `registration.findMany` and `eventGuest.findMany`, ensuring attendees who checked in are never disqualified from `ALL_REGISTERED` certificate batches.
    - Added unit test in `tests/unit/api/modules/certificates/certificate-batch.service.spec.ts` (28/28 passed) verifying both `REGISTERED` and `ATTENDED` members and guests are resolved.
  - **Affected Files:**
    - `apps/api/src/modules/certificates/issuance/participant-resolver.service.ts`
    - `tests/unit/api/modules/certificates/certificate-batch.service.spec.ts`
  - **Problem:** `resolveFromAllRegistered` queries `status = 'REGISTERED'`. Attendees who checked in have `status = 'ATTENDED'`, so marking attendance disqualifies students from receiving an "all registered" certificate.
  - **Remediation Plan:**
    1. Include both `REGISTERED` and `ATTENDED` in `resolveFromAllRegistered`.
    2. Add tests verifying both attended and registered participants receive certificates.

- [x] **TASK-032 [HIGH] [F25]: Atomic Passport Replacement & File Creation Staging**
  - **Severity:** High (Credential Deletion on File Failure)
  - **Completed:**
    - Verified staged execution in `PassportExportService.exportPassport` (`apps/api/src/modules/passports/services/passport-export.service.ts`) where PDF rendering and storage persistence complete prior to entering `prisma.$transaction` to supersede active passports and create the new record.
    - Increased passport number entropy from 3 random bytes (6 hex chars) to 8 random bytes (16 hex chars / 64-bit entropy) via `generatePassportNumber`.
    - Added bounded `P2002` unique constraint collision retry (`MAX_COLLISION_RETRIES = 3`) with compensating cleanup of orphaned storage files from failed attempts.
    - Added 3 unit tests in `tests/unit/api/modules/passports/passport-export.service.spec.ts` (12/12 passed) verifying 16-hex-char passport numbers, preservation of active passports when PDF/storage fails, and `P2002` collision retry with orphaned file cleanup.
  - **Affected Files:**
    - `apps/api/src/modules/passports/services/passport-export.service.ts`
    - `tests/unit/api/modules/passports/passport-export.service.spec.ts`
  - **Problem:** `exportPassport` marks all existing passports superseded before generating the new PDF. If PDF rendering or storage fails, the user is left with no valid passport. Passport numbers use 3 random bytes with no collision retry.
  - **Remediation Plan:**
    1. Stage the new PDF generation first; supersede old records in the same transaction that activates the new passport.
    2. Increase passport number entropy (UUID or 12+ hex chars) and add collision retry.

- [x] **TASK-033 [MEDIUM] [F40]: Sanitize and Encode Download Response Filenames (RFC 5987 / 6266)**
  - **Severity:** Medium (Header Injection / Download Malformation)
  - **Completed:**
    - Created `buildContentDispositionHeader(filename, disposition)` in `apps/api/src/common/utils/content-disposition.util.ts` stripping CR/LF/control characters and path separators, sanitizing quoted ASCII fallback filenames (normalizing diacritics and replacing quotes/semicolons/non-ASCII), and encoding full UTF-8 filenames using RFC 5987 `filename*=UTF-8''...`.
    - Updated all download and inline file endpoints across `CertificatesController`, `MePassportController`, `PassportsController`, `WorkspacesController`, `EventsController`, and `CalendarController` to use `buildContentDispositionHeader`.
    - Added 6 unit tests in `tests/unit/api/common/utils/content-disposition.util.spec.ts` (6/6 passed) covering ASCII, header injection prevention, quotes/semicolons, non-ASCII Unicode, RFC 5987 reserved chars, and empty fallbacks.
  - **Affected Files:**
    - `apps/api/src/common/utils/content-disposition.util.ts` (new)
    - `apps/api/src/modules/certificates/controllers/certificates.controller.ts`
    - `apps/api/src/modules/passports/controllers/me-passport.controller.ts`
    - `apps/api/src/modules/passports/controllers/passports.controller.ts`
    - `apps/api/src/modules/workspaces/workspaces.controller.ts`
    - `apps/api/src/modules/events/events.controller.ts`
    - `apps/api/src/modules/events/calendar.controller.ts`
    - `tests/unit/api/common/utils/content-disposition.util.spec.ts` (new)
  - **Problem:** Download endpoints interpolate raw filenames into `Content-Disposition`. Quotes or non-ASCII characters can produce malformed headers or download errors.
  - **Remediation Plan:**
    1. Create a standardized `buildContentDispositionHeader(filename)` utility using `filename* = UTF-8''...` encoding.
    2. Strip control characters and sanitize ASCII fallback names.
    3. Add unit tests for non-ASCII and quoted filenames.

- [x] **TASK-034 [MEDIUM] [F41]: Public Verification Integrity Enforcement (Strict Validation Before Assertion)**
  - **Severity:** Medium (False Verification Guarantee)
  - **Completed:**
    - Updated `CertificateVerificationService.verifyCertificate` (`apps/api/src/modules/certificates/verification/certificate-verification.service.ts`) to require both `storagePath` and `fileHash` and verify file existence + SHA-256 hash before returning `VerificationOutcome.VALID`, failing closed with `INTEGRITY_MISMATCH` if metadata is incomplete or the file is missing/tampered.
    - Updated `PassportVerificationService.verifyPassport` (`apps/api/src/modules/passports/services/passport-verification.service.ts`) with identical fail-closed enforcement requiring `storagePath`, `fileHash`, and passing storage integrity verification before asserting authenticity.
    - Added unit tests in `tests/unit/api/modules/certificates/certificate-verification.service.spec.ts` and `tests/unit/api/modules/passports/passport-verification.service.spec.ts` asserting fail-closed `INTEGRITY_MISMATCH` when `storagePath` or `fileHash` is missing.
  - **Affected Files:**
    - `apps/api/src/modules/certificates/verification/certificate-verification.service.ts`
    - `apps/api/src/modules/passports/services/passport-verification.service.ts`
    - `tests/unit/api/modules/certificates/certificate-verification.service.spec.ts`
    - `tests/unit/api/modules/passports/passport-verification.service.spec.ts`
  - **Problem:** Public verification returns `valid: true` if status is `ISSUED`/`ACTIVE`, checking file hash only if `storagePath` exists. An incomplete or unrendered record is publicly asserted as authentic.
  - **Remediation Plan:**
    1. Require `storagePath`, `fileHash`, and on-disk file existence before returning `valid: true`.
    2. Fail closed if verification metadata is incomplete.

- [x] **TASK-035 [MEDIUM] [F42]: Convert Passport Download GET to Read-Only & Require POST for Issuance**
  - **Severity:** Medium (Safe HTTP Method Mutation / Missing Rate Limit)
  - **Completed:**
    - Removed on-demand `exportPassport()` mutation from `PassportExportService.getLatestPassportDownload` (`apps/api/src/modules/passports/services/passport-export.service.ts`), returning `NotFoundException` (`ErrorCode.PASSPORT_NOT_FOUND`) when no active passport exists so `GET /api/me/passport/download` is strictly read-only.
    - Added `RateLimiterService` rate limiting (`passport-export:<userId>`, 10 requests/min) to `POST /api/me/passport/export` in `MePassportController` and `POST /api/passports/user/:userId/export` in `PassportsController` alongside global CSRF protection.
    - Added unit tests in `tests/unit/api/modules/passports/passport-export.service.spec.ts` (14/14 passed) and E2E test in `tests/e2e/passports.e2e-spec.ts` (21/21 passed) verifying 404 read-only behavior when no active passport exists.
  - **Affected Files:**
    - `apps/api/src/modules/passports/services/passport-export.service.ts`
    - `apps/api/src/modules/passports/controllers/me-passport.controller.ts`
    - `apps/api/src/modules/passports/controllers/passports.controller.ts`
    - `tests/unit/api/modules/passports/passport-export.service.spec.ts`
    - `tests/e2e/passports.e2e-spec.ts`
  - **Problem:** `GET me/passport/download` calls `exportPassport()` when no active passport exists, performing heavy PDF rendering and database mutations inside a GET request (exempt from CSRF).
  - **Remediation Plan:**
    1. Keep `GET` strictly read-only; return 404 or prompt if no passport exists.
    2. Require explicit `POST me/passport/export` for generation, protected by CSRF and rate limiting.

---

### Phase 5: Annual Rollover, Checklists, Workspaces & Transactions

- [x] **TASK-036 [HIGH] [F26]: Bind Rollover Scope Strictly to Selected Term & Academic Year**
  - **Severity:** High (Unintended Data Mutation Across Terms)
  - **Completed:**
    - Scoped `RolloverService.generatePreview` and `RolloverService.executeRollover` (`apps/api/src/modules/terms/rollover.service.ts`) strictly to `fromTerm` and `fromTerm.code`:
      - Outgoing role assignment queries and closures now filter `termStart <= fromTerm.endDate`, preventing future-term appointments (`termStart > fromTerm.endDate`) from being terminated, and resolve exact IDs before `updateMany`.
      - Graduating member lookups (`rosterEntry.findFirst` / `findMany`) now filter strictly by `academicYear: fromTerm.code` and `year >= 4`.
      - Unresolved workflow queries (`task`, `checklistRun`, `committeeAsset`) and task archival now filter strictly to `createdAt <= fromTerm.endDate` and `event.startsAt <= fromTerm.endDate` (or `eventId: null`), resolving exact `openTaskIds` before `updateMany`.
    - Updated `tests/unit/api/modules/terms/rollover.service.spec.ts` (16/16 passed) with dedicated term-scoping assertions.
  - **Affected Files:**
    - `apps/api/src/modules/terms/rollover.service.ts`
    - `tests/unit/api/modules/terms/rollover.service.spec.ts`
  - **Problem:** Rollover closes all non-admin role assignments with a null/future end, regardless of whether they belong to the outgoing term. It also cancels open tasks across all terms and queries students with year >= 4 without academic year filters.
  - **Remediation Plan:**
    1. Bind all closures strictly to `term_id === outgoingTermId`.
    2. Cancel only tasks belonging to the outgoing term.
    3. Preview exact IDs before execution.

- [x] **TASK-037 [HIGH] [F27]: Rollover Concurrency Locking & Database Single-Current-Term Invariant**
  - **Severity:** High (Race Condition / Multiple Active Terms)
  - **Completed:**
    - Added PostgreSQL partial unique index `uq_terms_single_current` (`CREATE UNIQUE INDEX IF NOT EXISTS "uq_terms_single_current" ON "academic_terms" ("is_current") WHERE "is_current" = true`) in migration `20261112000000_single_current_term_invariant` (with `down.sql`).
    - Updated `RolloverService.executeRollover` (`apps/api/src/modules/terms/rollover.service.ts`) to acquire a transaction-scoped PostgreSQL advisory lock (`SELECT pg_advisory_xact_lock(74281903)`) inside `prisma.$transaction` and re-verify source/target term states under the lock to prevent concurrent double-rollover TOCTOU races.
    - Added unit test in `tests/unit/api/modules/terms/rollover.service.spec.ts` (17/17 passed) and live PostgreSQL E2E test in `tests/e2e/term-rollover.e2e-spec.ts` (20/20 passed) verifying advisory lock acquisition, concurrent rollover rejection, and database-level enforcement of `uq_terms_single_current`.
  - **Affected Files:**
    - `apps/api/prisma/migrations/20261112000000_single_current_term_invariant/migration.sql` (new)
    - `apps/api/prisma/migrations/20261112000000_single_current_term_invariant/down.sql` (new)
    - `apps/api/src/modules/terms/rollover.service.ts`
    - `tests/unit/api/modules/terms/rollover.service.spec.ts`
    - `tests/e2e/term-rollover.e2e-spec.ts`
  - **Problem:** Concurrent rollover executions can race on which term is set active. Database schema lacks a partial unique index ensuring only one term has `is_current = true`.
  - **Remediation Plan:**
    1. Add PostgreSQL partial unique index: `CREATE UNIQUE INDEX uq_terms_single_current ON academic_terms (is_current) WHERE is_current = true`.
    2. Acquire advisory lock during rollover execution.

- [x] **TASK-038 [HIGH] [F28]: Immutable Checklist Run Snapshots & Sign-Off Enforcement**
  - **Severity:** High (Audit Integrity Flaw)
  - **Completed:**
    - Added `ChecklistRunItem` model (`checklist_run_items`) in `apps/api/prisma/schema.prisma` and migration `20261113000000_checklist_run_items` (with `down.sql` and `csi_app` DML grants).
    - Updated `ChecklistsService.createChecklistRun` (`apps/api/src/modules/workspaces/checklists.service.ts`) to snapshot all template `checklist.items` into isolated `ChecklistRunItem` records per run, and updated `getChecklistRuns` to return run-isolated snapshot items.
    - Added `ChecklistsService.updateChecklistRunItem` and `PATCH /api/workspaces/:committeeCode/checklist-runs/:runId/items/:itemId` in `WorkspacesController`, rejecting edits to signed-off runs with `ConflictException` (`CHECKLIST_RUN_ALREADY_SIGNED`) to preserve snapshot immutability.
    - Updated `SignOffChecklistRunSchema` (`packages/shared/src/schemas/checklist.schema.ts`) and `ChecklistsService.signOffChecklistRun` to block sign-off when run items remain incomplete unless `overrideIncomplete: true` and an explicit `overrideReason` (>= 5 chars) are provided and recorded in the audit log.
    - Added unit tests in `tests/unit/api/modules/workspaces/checklists.service.spec.ts` (8/8 passed) verifying incomplete sign-off blocking, override audit logging, and signed-off snapshot immutability.
  - **Affected Files:**
    - `apps/api/prisma/schema.prisma`
    - `apps/api/prisma/migrations/20261113000000_checklist_run_items/migration.sql` (new)
    - `apps/api/prisma/migrations/20261113000000_checklist_run_items/down.sql` (new)
    - `packages/shared/src/schemas/checklist.schema.ts`
    - `apps/api/src/modules/workspaces/checklists.service.ts`
    - `apps/api/src/modules/workspaces/workspaces.controller.ts`
    - `tests/unit/api/modules/workspaces/checklists.service.spec.ts`
  - **Problem:** Completion status lives on `ChecklistItem` linked to `Checklist`, not `ChecklistRun`. Different event runs share the same items. Sign-off does not verify that all required items are complete.
  - **Remediation Plan:**
    1. Create `ChecklistRunItem` model snapshotting item state per run.
    2. Block sign-off unless all required items are marked completed or explicit override is recorded.

- [x] **TASK-039 [HIGH] [F29]: Enforce Atomic Transactions for Business Mutations & Audit Logs**
  - **Severity:** High (Audit Log Inconsistency)
  - **Completed:**
    - Wrapped `EventsService.createEvent` and `EventsService.updateEvent` (`apps/api/src/modules/events/events.service.ts`) in `prisma.$transaction`, committing event writes and `EVENT_CREATED` / `EVENT_UPDATED` audit log entries atomically.
    - Wrapped `TasksService.createTask`, `TasksService.updateTask`, and `TasksService.deleteTask` (`apps/api/src/modules/workspaces/tasks.service.ts`) in `prisma.$transaction` with their corresponding audit log entries.
    - Wrapped `AssetsService.reviewAsset` (`apps/api/src/modules/workspaces/assets.service.ts`) and `ChecklistsService.createChecklist`, `createChecklistRun`, `updateChecklistRunItem`, and `signOffChecklistRun` (`apps/api/src/modules/workspaces/checklists.service.ts`) in `prisma.$transaction` with their corresponding audit log entries.
    - Removed the `try { ... } catch {}` audit-swallowing block in `WorkspacesService.getWorkspaceDetails` (`apps/api/src/modules/workspaces/workspaces.service.ts`) so audit failures fail closed rather than silently dropping audit evidence.
    - Updated `tests/unit/api/modules/workspaces/tasks.service.spec.ts` and `tests/unit/api/modules/workspaces/checklists.service.spec.ts` with `$transaction` support and verified all event & workspace unit/E2E suites.
  - **Affected Files:**
    - `apps/api/src/modules/events/events.service.ts`
    - `apps/api/src/modules/workspaces/tasks.service.ts`
    - `apps/api/src/modules/workspaces/workspaces.service.ts`
    - `apps/api/src/modules/workspaces/assets.service.ts`
    - `apps/api/src/modules/workspaces/checklists.service.ts`
    - `tests/unit/api/modules/workspaces/tasks.service.spec.ts`
    - `tests/unit/api/modules/workspaces/checklists.service.spec.ts`
  - **Problem:** Many services execute domain mutations and write audit log records in separate database calls without transactions. If audit logging fails, the mutation persists without audit evidence.
  - **Remediation Plan:**
    1. Wrap business mutations and their corresponding audit entries in `prisma.$transaction`.
    2. Remove audit failure catch-and-swallow blocks in workspace services.

- [x] **TASK-040 [MEDIUM] [F47]: Query Optimization & Bounded Pagination for Tasks, Checklists, Assets & Reporting**
  - **Severity:** Medium (Performance Degradation / Unbounded Growth)
  - **Completed:**
    - Created `normalizePagination` utility in `apps/api/src/common/utils/pagination.util.ts` enforcing bounded defaults (`DEFAULT_PAGE_SIZE = 50`, `MAX_PAGE_SIZE = 100`).
    - Added bounded `skip`/`take` pagination (and `count` totals) to `TasksService.getTasks`, `ChecklistsService.getChecklists`, `ChecklistsService.getChecklistRuns`, and `AssetsService.getAssets`, and wired optional `page` and `limit` query params in `WorkspacesController`.
    - Eliminated N+1 `roleAssignment.count` and `event.count` queries in `TermsService.getTerms` (`apps/api/src/modules/terms/terms.service.ts`) by computing all term counts in a single SQL `COUNT` aggregation query via `$queryRaw`.
    - Optimized `fetchSessions` in `apps/web/src/app/scanner/page.tsx` to query up to 50 upcoming events and fetch attendance sessions concurrently via `Promise.allSettled` instead of sequential `for...await` requests.
    - Updated `tests/unit/api/modules/terms/terms.service.spec.ts` to assert single-query `$queryRaw` aggregation with zero N+1 `count` calls.
  - **Affected Files:**
    - `apps/api/src/common/utils/pagination.util.ts` (new)
    - `apps/api/src/modules/workspaces/tasks.service.ts`
    - `apps/api/src/modules/workspaces/checklists.service.ts`
    - `apps/api/src/modules/workspaces/assets.service.ts`
    - `apps/api/src/modules/workspaces/workspaces.controller.ts`
    - `apps/api/src/modules/terms/terms.service.ts`
    - `apps/web/src/app/scanner/page.tsx`
    - `tests/unit/api/modules/terms/terms.service.spec.ts`
  - **Problem:** Tasks, assets, and checklists load unbounded collections into memory. Terms listing suffers from N+1 count queries. Scanner loads only first 10 upcoming events and fetches sessions sequentially.
  - **Remediation Plan:**
    1. Implement cursor-based or offset pagination with strict default/max limits.
    2. Use SQL `COUNT` aggregations in single query.
    3. Optimize scanner session queries.

---

### Phase 6: Privacy, Data Protection, DPDP & Retention System

- [x] **TASK-041 [HIGH] [B05 / CR-004]: Fix Missing `updated_at` Column in Retention Purge SQL**
  - **Severity:** High (DPDP Privacy Compliance Failure / SQL Error)
  - **Completed:**
    - Removed the non-existent `"updated_at" = NOW()` assignment from the raw `UPDATE "event_guests"` SQL query in `scripts/maintenance/run-retention-purge.ts`.
    - Extracted and exported `executeRetentionPurge(prisma, guestRetentionDays, now)` wrapping session/token/idempotency purge, guest anonymization, and `DPDP_RETENTION_PURGE` audit logging in `prisma.$transaction`.
    - Added live PostgreSQL E2E integration test in `tests/e2e/retention-purge.e2e-spec.ts` verifying guest anonymization against the migrated `event_guests` schema, retention window boundary preservation, and audit log creation.
  - **Affected Files:**
    - `scripts/maintenance/run-retention-purge.ts`
    - `tests/e2e/retention-purge.e2e-spec.ts` (new)
  - **Problem:** Retention script executes `UPDATE event_guests ... SET updated_at = NOW()`. The `event_guests` table does not have an `updated_at` column in any migration or Prisma model. The privacy purge fails every time it executes.
  - **Remediation Plan:**
    1. Remove `updated_at = NOW()` from the raw SQL query in `scripts/maintenance/run-retention-purge.ts`.
    2. Add integration tests executing the retention purge against a migrated PostgreSQL database.

- [x] **TASK-042 [MEDIUM] [F31 / AUD-PRIV]: Strict Retention Purge Configuration Validation**
  - **Severity:** Medium (Operational Safety)
  - **Completed in Phase A:** Added strict numeric parsing, range validation (1–3650 days), trimming, rejection of non-numeric suffixes (`90days`), negative values, and decimals in `scripts/maintenance/run-retention-purge.ts`. 10/10 unit tests passing in `tests/unit/api/maintenance/retention-purge.spec.ts`.

- [x] **TASK-043 [MEDIUM] [F32]: Centralize & Unify Photo Consent Verification across All API Surfaces**
  - **Severity:** Medium (Privacy Leakage)
  - **Completed:**
    - Created centralized DPDP photo consent predicate `resolveAuthorizedPhotoUrl` in `apps/api/src/common/utils/photo-consent.util.ts`.
    - Applied `resolveAuthorizedPhotoUrl` across all user/member photo surfaces:
      - `WorkspacesService.getWorkspaceDetails` (`apps/api/src/modules/workspaces/workspaces.service.ts`), redacting `avatarUrl` for other committee members unless `photoConsent` is `true` (while allowing self-view).
      - `UsersService` (`apps/api/src/modules/users/users.service.ts`) across `findAll`, `findById`, `updatePhotoConsent`, and `updateStatus`.
      - `IdCardService.getIdCard` (`apps/api/src/modules/id-card/id-card.service.ts`), `AuthMiddleware` (`apps/api/src/common/middleware/auth.middleware.ts`), and `AuthService` (`apps/api/src/modules/auth/auth.service.ts`).
    - Added unit tests in `tests/unit/api/common/utils/photo-consent.util.spec.ts` (5/5 passed) and `tests/unit/api/modules/workspaces/workspaces.service.spec.ts` (7/7 passed).
  - **Affected Files:**
    - `apps/api/src/common/utils/photo-consent.util.ts` (new)
    - `apps/api/src/modules/users/users.service.ts`
    - `apps/api/src/modules/workspaces/workspaces.service.ts`
    - `apps/api/src/modules/id-card/id-card.service.ts`
    - `apps/api/src/common/middleware/auth.middleware.ts`
    - `apps/api/src/modules/auth/auth.service.ts`
    - `tests/unit/api/common/utils/photo-consent.util.spec.ts` (new)
    - `tests/unit/api/modules/workspaces/workspaces.service.spec.ts`
  - **Problem:** `UsersService` redacts photos when `photoConsent` is false, but ID card, auth middleware, and workspace endpoints return avatars without checking consent.
  - **Remediation Plan:**
    1. Centralize photo redaction predicate: redact photo URLs unless viewer is user themselves, an administrator, or consent is `true`.
    2. Add tests for false/withdrawn photo consent across all endpoints.

- [x] **TASK-044 [MEDIUM] [B20 / F30]: Reconcile Phone & Sensitive Field Encryption Claims or Implement Encryption**
  - **Severity:** Medium (Documentation / Specification Mismatch)
  - **Completed:**
    - Updated `README.md` (Core Engineering Principles & DPDP Safeguards) to accurately document that authenticated AES-256-GCM encryption (`APP_ENCRYPTION_KEY`) is used for cryptographic secrets (such as rotating attendance TOTP session secrets), while `User.phone` and `EventGuest.phone` (`VARCHAR(20)`) are protected through RBAC/data minimization and automated post-event DPDP retention anonymization.
  - **Affected Files:**
    - `README.md`
  - **Problem:** README claims phone numbers and emergency contacts are encrypted with AES-256-GCM. In reality, `User.phone` and `EventGuest.phone` are plain `VARCHAR(20)`. AES-GCM is only used for attendance TOTP secrets.
  - **Remediation Plan:**
    1. Either implement field-level encryption for phone numbers or update README to accurately describe what is encrypted.

---

### Phase 7: Network Security, HTTP Headers, CSRF & Rate Limiting

- [x] **TASK-045 [HIGH] [B17 / HR-001 / F34]: Distributed Rate Limiting & Abuse Prevention Controls**
  - **Severity:** High (Multi-Instance Bypass / DoS Vulnerability)
  - **Affected Files:**
    - `apps/api/prisma/schema.prisma`
    - `apps/api/prisma/migrations/20261114000000_rate_limit_entries/migration.sql`
    - `apps/api/src/common/services/rate-limiter.service.ts`
    - `apps/api/src/modules/auth/auth.controller.ts`
  - **Completed:** Added `RateLimitEntry` Prisma model and migration (`20261114000000_rate_limit_entries`) for atomic PostgreSQL-backed distributed rate limiting in `RateLimiterService` (with in-memory fallback when `PrismaService` is not injected), updated all controllers and `PublicVerificationRateLimitGuard` to `await` rate-limit checks, split login rate limiting into separate per-email (`5/15m`) and per-IP (`20/15m`) counters without resetting the IP counter on a single success, and added IP rate limits to `/api/auth/verify-email`, `/api/auth/reset-password`, and `/api/auth/forgot-password`.

- [x] **TASK-046 [HIGH] [B21 / HR-008 / F36]: Correct Referrer-Policy Configuration for Token-Bearing Pages**
  - **Severity:** High (Credential Leakage via Referer Header)
  - **Affected Files:**
    - `apps/web/next.config.ts`
    - `tests/unit/web/security-headers.spec.ts`
  - **Completed:** Replaced the non-existent `/(auth)/:path*` header rule in `apps/web/next.config.ts` with explicit `Referrer-Policy: no-referrer` rules for `/reset-password`, `/verify-email`, and `/register` (both exact routes and `/:path*` subpaths), and added verification tests in `tests/unit/web/security-headers.spec.ts`.

- [x] **TASK-047 [MEDIUM] [B22 / F33]: CSRF Protection Cryptographic Signing & Host-Only Cookie Hardening**
  - **Severity:** Medium (CSRF Hardening / Configuration Cleanup)
  - **Affected Files:**
    - `apps/api/src/common/crypto/tokens.ts`
    - `apps/api/src/common/guards/csrf.guard.ts`
    - `apps/api/src/modules/auth/auth.controller.ts`
    - `apps/web/src/lib/api-client.ts`
    - `apps/web/src/app/passport/page.tsx`
  - **Completed:** Added HMAC-SHA256 CSRF token signing/verification (`signCsrfToken`, `verifyCsrfToken`, `constantTimeEqual`) bound to `CSRF_SECRET`, added `getCsrfCookieName` using the `__Host-csi_csrf` host-only cookie prefix in production (and updated web clients to read `(?:__Host-)?csi_csrf`), and updated unit and E2E tests.

- [x] **TASK-048 [MEDIUM] [B22 / F37]: Content Security Policy (CSP) & HTTP Strict Transport Security (HSTS)**
  - **Severity:** Medium (Defense-in-Depth Gap)
  - **Affected Files:**
    - `apps/web/next.config.ts`
    - `apps/api/src/main.ts`
    - `tests/unit/web/security-headers.spec.ts`
  - **Completed:** Added `Content-Security-Policy-Report-Only` to `apps/web/next.config.ts`, enabled production-only HSTS (`max-age=63072000; includeSubDomains; preload`) in both `apps/web/next.config.ts` and `apps/api/src/main.ts` (Helmet), and added CSP verification assertions in `tests/unit/web/security-headers.spec.ts`.

- [x] **TASK-049 [MEDIUM] [F35]: Explicit Private & No-Store Caching Directives for Sensitive Endpoints**
  - **Severity:** Medium (Cache Poisoning / Sensitive Data Exposure)
  - **Affected Files:**
    - `apps/api/src/common/decorators/no-store.decorator.ts`
    - `apps/api/src/common/interceptors/cache-control.interceptor.ts`
    - `apps/api/src/common/filters/global-exception.filter.ts`
    - `apps/api/src/app.module.ts`
    - `apps/api/src/modules/auth/auth.controller.ts`
    - `apps/api/src/modules/id-card/id-card.controller.ts`
    - `apps/api/src/modules/id-card/me-id-card.controller.ts`
    - `apps/api/src/modules/passports/controllers/me-passport.controller.ts`
  - **Completed:** Added `@NoStore()` decorator and global `CacheControlInterceptor` (`APP_INTERCEPTOR`) setting `Cache-Control: no-store, private` and `Pragma: no-cache` on all authenticated and `@NoStore()` endpoints, updated `GlobalExceptionFilter` to emit `Cache-Control: no-store, private`, applied `@NoStore()` to auth/ID-card/passport controllers, and added unit tests in `tests/unit/api/common/interceptors/cache-control.interceptor.spec.ts`.

- [x] **TASK-050 [MEDIUM] [F36]: Comprehensive URL & Log Redaction for Tokens and PII**
  - **Severity:** Medium (Sensitive Data in Logs)
  - **Affected Files:**
    - `apps/api/src/common/utils/log-sanitizer.util.ts`
    - `apps/api/src/app.module.ts`
    - `apps/api/src/modules/certificates/batches/certificate-batch-processor.service.ts`
    - `tests/unit/api/common/utils/log-sanitizer.util.spec.ts`
  - **Completed:** Added `sanitizeLogUrl` and `sanitizeLogQuery` wired into Pino's `req` serializer in `AppModule` to strip query strings on sensitive auth/verification routes and redact sensitive query parameters (`token`, `code`, `secret`, `email`, etc.), expanded Pino `redact.paths` for CSRF headers and `recipientEmail`, removed `cert.recipientEmail` interpolation from `CertificateBatchProcessorService` warning logs, and added unit tests.

---

### Phase 8: Database Security, Disaster Recovery & Backup Verification

- [x] **TASK-051 [HIGH] [B14 / F18 / F19]: Reconcile Backup & Restore Storage Paths (`STORAGE_ROOT_DIR` & CI Paths)**
  - **Severity:** High (Backup Data Loss / Broken CI Pipeline)
  - **Affected Files:**
    - `scripts/database/backup.ts`
    - `scripts/database/restore-drill.ts`
    - `.github/workflows/ci.yml`
  - **Completed:** Made `backup.ts` fail immediately whenever storage asset packaging fails (instead of silently warning in non-production), added `--backups-dir` (`backupsDir`) to `restore-drill.ts` so drill verification can target any backup output directory, and aligned `.github/workflows/ci.yml` to pass `STORAGE_ROOT_DIR: /tmp/csi-storage`, write backups to `storage/ci_backups`, and run `restore-drill.ts --backups-dir storage/ci_backups --reports-dir storage/ci_backups/drill_reports --verify-only`.

- [x] **TASK-052 [HIGH] [F20 / Gate 1]: Format-Aware Binary TAR Parser with Strict Resource Limits**
  - **Severity:** High (Symlink Traversal / Zip Bomb / Header Injection)
  - **Completed in Phase A:**
    - Implemented binary USTAR/GNU/PAX parser in `scripts/database/backup.ts`.
    - Checksum verification for 512-byte header blocks (`calculateTarHeaderChecksum`).
    - PAX attributes parsing (`parsePaxAttributes`) with linkpath injection rejection.
    - Limits enforced: `MAX_DECOMPRESSED_ARCHIVE_BYTES` (250 MB), `MAX_ARCHIVE_MEMBER_COUNT` (5,000), `MAX_SINGLE_FILE_BYTES` (50 MB).
    - In-process exclusive writing (`{ flag: 'wx', mode: 0o600 }`) and directory jail checks (`0o700`).
    - 80/80 unit tests passing in `tests/unit/api/database/backup-and-restore.spec.ts`.

- [x] **TASK-053 [HIGH] [Group A]: Dedicated Restore Drill Target Validation & PostgreSQL Role Authorization**
  - **Severity:** High (Destructive Restore Prevention)
  - **Completed in Phase A:**
    - Replaced denylist with strict allowlist (`csi_gcet_test`, `csi_gcet_restore_drill`).
    - Superuser rejection and dedicated `csi_migrator` validation querying `pg_roles` catalog attributes.
    - Production mode completely rejects restore operations.

- [x] **TASK-054 [HIGH] [Group A]: Composite Foreign Key & Audit Trigger Integrity Query Builder**
  - **Severity:** High (Data Integrity Verification)
  - **Completed in Phase A:**
    - Implemented composite foreign key query generator handling `MATCH SIMPLE` and `MATCH FULL` semantics across multi-column constraints.
    - Implemented `audit_log` trigger immutability verification.

- [x] **TASK-055 [HIGH] [Group A]: Migration Lifecycle Disposability Safety Gate & Sequence Permission Grants**
  - **Severity:** High (Accidental DOWN Migration Safety)
  - **Completed in Phase A:**
    - Gate requires `TEST_DATABASE_DISPOSABLE=true` before running destructive down migrations.
    - Verified `down.sql` sequence permission revocation rollback.

- [x] **TASK-056 [HIGH] [F16]: Multi-Database Initialization Script (`db-setup.sql`) Connection Switching**
  - **Severity:** High (Setup Failure on Fresh Install)
  - **Affected Files:**
    - `scripts/database/db-setup.sql`
    - `SETUP.md`
  - **Completed:** Added active `\set ON_ERROR_STOP on`, `\c csi_gcet_dev`, and `\c csi_gcet_test` connection-switching meta-commands to `scripts/database/db-setup.sql` so `psql -f` configures extensions and default privileges on each target database instead of the maintenance DB, and updated `SETUP.md` with `psql -v ON_ERROR_STOP=1` instructions.

- [x] **TASK-057 [HIGH] [Group A / Gate 2]: End-to-End Live Disaster Recovery Drill & Automated DR Report**
  - **Severity:** High (Disaster Recovery Proof)
  - **Affected Files:**
    - `scripts/database/backup.ts`
    - `scripts/database/restore-drill.ts`
  - **Completed:** Provisioned isolated target database `csi_gcet_restore_drill`, fixed `tar` root `.` segment handling in `validateSafeArchiveMemberPath` (`backup.ts`) and PostgreSQL `name[]` array string parsing (`{col}`) in `restore-drill.ts`, executed a full end-to-end backup and live `pg_restore` + storage extraction drill (`BACKUP VERIFICATION: PASS`, `STORAGE VERIFICATION: PASS`, `DATABASE RESTORE: SUCCESS`, `STORAGE RESTORE: PASS`, `FULL RECOVERY: PASS` across 31 tables, 54 foreign keys, audit trigger, and 82 storage files/checksums), and generated the automated DR markdown report.

---

### Phase 9: Comprehensive API Validation, Error Handling & Client Resilience

- [x] **TASK-058 [MEDIUM] [F45]: Centralized UUID Validation Pipes & Standardized API Error Envelopes**
  - **Severity:** Medium (Input Validation / 500 Error Leakage)
  - **Affected Files:**
    - `apps/api/src/common/filters/global-exception.filter.ts`
    - `apps/api/src/modules/events/events.controller.ts`
    - `apps/api/src/modules/workspaces/workspaces.controller.ts`
    - All UUID-parameterized controllers (`drives`, `members`, `attendance`, `certificates`, `public-verification`, `passports`, `terms`, `users`, `venues`)
  - **Completed:** Added `ParseUUIDPipe` to all UUID route parameters across 11 controllers (preserving non-UUID slug/code params like `events/:slug` and `verify/:code`), mapped Prisma known request errors (`P2002` -> `409`, `P2025` -> `404`, `P2003`/`P2023`/`P2000` -> `400`) in `GlobalExceptionFilter`, and added unit tests in `tests/unit/api/common/filters/global-exception.filter.spec.ts`.

- [x] **TASK-059 [MEDIUM] [F46]: Role Tenure & Membership Expiry Unification across API Surfaces**
  - **Severity:** Medium (Inconsistent Identity Representation)
  - **Affected Files:**
    - `apps/api/src/common/utils/role-tenure.util.ts`
    - `apps/api/src/modules/id-card/id-card.service.ts`
    - `apps/api/src/modules/users/users.service.ts`
    - `apps/api/src/modules/dashboard/dashboard.service.ts`
    - `apps/api/src/common/middleware/auth.middleware.ts`
  - **Completed:** Created centralized `role-tenure.util.ts` (`getActiveRoles`, `buildActiveRoleAssignmentWhere`, `isRoleAssignmentActive`, `extractActiveRoleCodes`) enforcing both `termStart <= now` and `(termEnd IS NULL OR termEnd >= now)` uniformly across `AuthMiddleware`, `IdCardService`, `UsersService`, and `DashboardService`, and added unit tests in `tests/unit/api/common/utils/role-tenure.util.spec.ts`.

- [x] **TASK-060 [MEDIUM] [F48]: Frontend API Client Timeout, Retry, and Session Expiry Synchronization**
  - **Severity:** Medium (Frontend Resilience & UX)
  - **Affected Files:**
    - `apps/web/src/lib/api-client.ts`
    - `apps/web/src/components/auth-context.tsx`
    - `tests/unit/web/api-client.spec.ts`
  - **Completed:** Added a default 15-second `AbortController` timeout (`DEFAULT_REQUEST_TIMEOUT_MS = 15_000`, throwing `408 REQUEST_TIMEOUT`), idempotent `GET`/`HEAD` single retry on transient network/502-504 errors, `AUTH_SESSION_EXPIRED_EVENT` dispatch on 401 responses from protected endpoints, `AuthProvider` synchronization clearing user state and redirecting to `/login?reason=session_expired` when an active session expires, and unit tests.

- [x] **TASK-061 [MEDIUM] [B23 / F51]: Full Browser End-to-End Test Suite (Playwright) & Role Journeys**
  - **Severity:** Medium (Test Coverage Quality)
  - **Affected Files:**
    - `playwright.config.ts`
    - `package.json`
    - `tests/e2e/browser/role-journeys.spec.ts`
  - **Completed:** Installed `@playwright/test` and Chromium, configured `playwright.config.ts` and `npm run test:browser`, and implemented live Chromium browser E2E role-journey tests in `tests/e2e/browser/role-journeys.spec.ts` covering public pages (`/`, `/events`, `/verify`), member signup (`/register`), member login/dashboard/ID card/passport, and admin login/member approvals/academic terms/scanner. All 4 browser tests passed against live Next.js + NestJS + PostgreSQL.

---

### Phase 10: Production Operations, Documentation Integrity & Governance

- [x] **TASK-062 [MEDIUM] [B19 / F49]: Remove Fabricated Public Landing Page Statistics & Query Real Totals**
  - **Severity:** Medium (Truthfulness in Public Reporting)
  - **Affected Files:**
    - `apps/api/src/modules/public/public.service.ts`
    - `apps/web/src/app/page.tsx`
    - `apps/web/src/components/landing/counter.tsx`
    - `tests/unit/api/modules/public/public.service.spec.ts`
  - **Completed:** Updated `PublicService.getStatus()` to query real `prisma.certificate.count({ where: { status: 'issued' } })` totals instead of hardcoded `0`, removed all fabricated fallback statistics (`120`, `15`, `95`, `14`, `85`) from `apps/web/src/app/page.tsx`, updated `Counter` to display `"Temporarily unavailable"` when API status is unavailable, and added unit tests in `tests/unit/api/modules/public/public.service.spec.ts`.

- [x] **TASK-063 [MEDIUM] [B20 / F53]: Audit & Reconcile README Claims (WCAG, DPDP, Permissions)**
  - **Severity:** Medium (Documentation Accuracy / Legal & Governance Risk)
  - **Affected Files:**
    - `README.md`
    - `SETUP.md`
  - **Completed:** Reconciled `README.md` and `SETUP.md` to accurately reflect `DenyByDefaultGuard` and `@RequirePermission()` / `@Authenticated()` / `@Public()` decorators, HMAC-SHA256 `CsrfGuard` protection, token-pair contrast verification (`check:contrast`), privacy/data-minimization safeguards, and `npm run test:browser` (Playwright), removing overstated "enterprise-grade" and blanket WCAG/DPDP compliance claims.

- [x] **TASK-064 [HIGH] [B15 / F50 / HR-006]: Reproducible Production Deployment Assets (Systemd/Docker, Caddy/Nginx, Cron, Alerts)**
  - **Severity:** High (Production Reproducibility)
  - **Affected Files:**
    - `deploy/csi-api.service`
    - `deploy/csi-web.service`
    - `deploy/Caddyfile`
    - `deploy/docker-compose.yml`
    - `deploy/crontab`
    - `docs/OPERATIONS_RUNBOOK.md`
  - **Completed:** Created hardened Systemd unit files (`csi-api.service`, `csi-web.service`), Caddy 2 TLS/HSTS reverse-proxy config (`Caddyfile`), single-host `docker-compose.yml`, scheduled backup/verification/retention/healthcheck `crontab`, and `docs/OPERATIONS_RUNBOOK.md` covering releases, `prisma migrate deploy`, secret rotation, and disaster recovery.

- [x] **TASK-065 [LOW] [B26]: Repository Licensing Resolution with Faculty Governance**
  - **Severity:** Low (Governance / Contradictory Terms)
  - **Affected Files:**
    - `LICENSE`
  - **Completed:** Replaced the student-tenure lockout clauses in `LICENSE` with an Institutional Proprietary License with CSI GCET SB Faculty Advisor & Executive Committee governance, permitting public audit/evaluation cloning while establishing automatic leadership handover on academic term rollover.

- [x] **TASK-066 [LOW] [B27 / F54]: Large Page Component Refactoring & SEO Infrastructure**
  - **Severity:** Low (Maintainability / SEO Discovery)
  - **Affected Files:**
    - `apps/web/src/app/sitemap.ts`
    - `apps/web/src/app/robots.ts`
    - `apps/web/src/app/admin/venues/page.tsx` & `apps/web/src/components/admin/venues/`
    - `apps/web/src/app/admin/terms/page.tsx` & `apps/web/src/components/admin/terms/`
    - `apps/web/src/app/workspaces/[code]/page.tsx` & `apps/web/src/components/workspaces/`
  - **Completed:** Added Next.js `sitemap.ts` and `robots.ts` for public route discoverability while disallowing private/admin/token-bearing paths, and extracted focused sub-components for `admin/venues/page.tsx` (`VenuesCatalogTab`, `VenueConflictDetectorTab`, `VenueFormModal`), `admin/terms/page.tsx` (`CreateTermModal`, `RolloverWizardModal`, `TermSnapshotModal`, `RolloverHistoryModal`), and `workspaces/[code]/page.tsx` (`WorkspaceTasksTab`, `WorkspaceChecklistsTab`, `WorkspaceAssetsTab`).

---

## Execution Protocol

Every turn in pair programming will address **exactly one item at a time** in strict order of priority:
1. Announce the task being addressed (e.g., `TASK-001`).
2. Inspect the relevant files and write the focused fix.
3. Add unit/integration regression tests for the specific issue.
4. Run focused tests, monorepo typecheck, and full test suite to guarantee 0 regressions.
5. Update this `docs/TODO.md` file by marking the task as completed (`- [x]`).
6. Present the diff, test evidence, and report to the user before proceeding to the next item.

