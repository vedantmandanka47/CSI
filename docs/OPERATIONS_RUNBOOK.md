# CSI GCET SB — Production Operations Runbook

This runbook covers single-host production deployment, database migrations, secret rotation, automated backups, disaster recovery drills, and health monitoring.

---

Follow the [Version 1 release checklist](V1_RELEASE.md) for staging, production prerequisites, monitoring and rollback.

## 1. Host Topology & Services

- **Reverse Proxy:** Caddy 2 (`deploy/Caddyfile`) terminating TLS/HTTPS and forwarding `/api/*` to `127.0.0.1:4000` and all other routes to `127.0.0.1:3000`.
- **API Service:** `deploy/csi-api.service` (NestJS 11 on `127.0.0.1:4000`).
- **Web Service:** `deploy/csi-web.service` (Next.js 15.5 on `127.0.0.1:3000`).
- **Database:** Native PostgreSQL 16+ / 18+ with least-privilege runtime role (`csi_app`) and schema owner (`csi_migrator`).
- **Storage Root:** `/var/lib/csi-gcet/storage` configured via `STORAGE_ROOT_DIR`.

---

## 2. Release & Deployment Procedure

1. Use a clean checkout of the reviewed `main` tip in `/opt/csi-gcet-sb`. Confirm the HEAD SHA matches GitHub's `origin/main` before building. Follow the release checklist for backups and rollback. Serialize production deployments on this host.
2. Install dependencies and build the monorepo:
   ```bash
   npm ci
   npm run build
   ```
3. Run database migrations using `MIGRATION_DATABASE_URL` (`csi_migrator`):
   ```bash
   set -a && source /etc/csi-gcet/api.env && set +a
   npm run db:migrate:deploy --workspace=apps/api
   set +a
   ```
4. From a fresh deployment shell in the repository root, activate production with the following command. This is the production restart step and **publishes a GitHub release** after readiness succeeds. Never use it for rehearsal, rollback, local preview or a routine service restart.
   ```bash
   node deploy/activate-production.mjs --production
   ```

### Production release requirements

The operator must have read access to the Git origin, write access to the web build directory, permission to restart both units via noninteractive sudo and an operator-scoped `GH_TOKEN` for `vedantmandanka47/CSI` with repository Contents write and permission to create release tags. Supply it through the deployment secret manager for this command only. Keep it out of shell history, builds, application environment files and services. Use the host's installed Node.js. No GitHub Actions write grant is needed.

The command checks the repository and clean main branch against the remote, restarts the services, then checks API database readiness, the web homepage and the deployed build commit at `/version`. It rechecks main before publishing. CI, pushes and merges alone never publish a release. A direct systemd restart skips the release step.

The first successful deployment in each UTC month uses `vYYYY.MM.1`. Later commits increment the highest numeric suffix. A retry of the same commit reuses its tag, including a retry after a failed release request. The command creates a lightweight Git tag on GitHub and a published GitHub release with generated notes. Fetch tags to see them in a different clone. It writes the verified release metadata atomically to `apps/web/.next/csi-release.json` and checks the running web endpoint. The web service must start in `apps/web` as it does under npm workspaces.

Verify the public HTTPS `GET /version` response against GitHub. Only `version` and the 12-character `commit` are returned. Unreleased builds or missing/mismatched metadata produce a null version. A build without Git information returns a null commit and cannot pass activation. Preserve metadata with each matching rollback artifact.

If activation fails, check running services before retrying. Restart and publication are separate operations. A release failure can leave a running deployment, a remote tag or a published release. Resolve the reported stage and rerun the command only while that commit is still the main tip. Never force-move tags. If main moved, review the running revision separately before deploying again.

---

## 3. Secret Rotation

Secrets are stored in `/etc/csi-gcet/api.env` (`chmod 600`, owned by `csi:csi`). Generate fresh values with `npm run gen:secrets`:

- **`SESSION_SECRET` / `CSRF_SECRET`:** Update in `/etc/csi-gcet/api.env` and restart `csi-api`. Active CSRF tokens and sessions will re-issue cleanly on next login/handshake.
- Rotate `APP_ENCRYPTION_KEY` only after migrating all encrypted fields, including account MFA and attendance secrets. Preserve the prior key securely for backup recovery.
- **`QR_SIGNING_PRIVATE_KEY` / `QR_SIGNING_PUBLIC_KEY` (Ed25519):** Update keypair and increment `QR_KEY_ID` (e.g., `csi-qr-key-v2`), then restart `csi-api`. Rotating 60-second QR passes will immediately sign with the new key.

---

## 4. Backup, Retention Purge & Disaster Recovery

Cron automation (`deploy/crontab`) schedules:
- **Daily Backup (`02:15`):** Exports PostgreSQL custom dump + `STORAGE_ROOT_DIR` tar.gz archive with SHA-256 manifest to `/var/backups/csi-gcet`.
- **Weekly Archive Verification (`03:00` Sun):** Runs `restore-drill.ts --verify-only`.
- **Weekly DPDP Retention Purge (`03:30` Sun):** Purges expired sessions/tokens and anonymizes concluded guest PII beyond `GUEST_RETENTION_DAYS`.

For a full live restore drill against an isolated empty `csi_gcet_restore_drill` database:
```bash
npx tsx scripts/database/restore-drill.ts --target csi_gcet_restore_drill --backups-dir /var/backups/csi-gcet --reports-dir /var/backups/csi-gcet/drill_reports
```

---

## 5. Monitoring & Alerting

- **Readiness Endpoint:** `GET /api/health/ready` verifies live PostgreSQL connectivity.
- **Liveness Probe:** `deploy/crontab` probes `/api/health/ready` every 5 minutes and logs failures to `journald` (`csi-health`).
- Configure the [provider-neutral alert and uptime checks](PREDEPLOY.md) on the host and an independent runner.
