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

1. Pull the tagged release into `/opt/csi-gcet-sb` as the `csi` user.
2. Install dependencies and build the monorepo:
   ```bash
   npm ci
   npm run build
   ```
3. Run database migrations using `MIGRATION_DATABASE_URL` (`csi_migrator`):
   ```bash
   set -a && source /etc/csi-gcet/api.env && set +a
   npm run db:migrate:deploy --workspace=apps/api
   ```
4. Restart services and verify readiness:
   ```bash
   sudo systemctl restart csi-api csi-web
   curl -fsS http://127.0.0.1:4000/api/health/ready
   ```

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
