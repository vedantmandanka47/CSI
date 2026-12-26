# Deployment checks

## Off-site recovery

Provision age, rclone and an encrypted private backup directory. Keep the age identity with the recovery operator on a separate host. Only its public recipient belongs in CSI_BACKUP_RECIPIENT. Configure CSI_BACKUP_REMOTE as a dedicated rclone remote and path with restricted access. Configure seven-day expiry for objects, old versions and replicas. The daily cron job runs deploy/offsite.sh after a successful backup. Missing configuration fails the copy. Check offsite.log and alert on any nonzero exit or missing daily object.

The script packages the database, storage and manifest, encrypts before upload and compares the downloaded ciphertext. Preserve the current erasure journal independently with encrypted replication. A historic copy cannot authorize a restore.

On a private recovery host with umask 077, download one bundle into an empty directory. Run `age -d -i "$IDENTITY" -o bundle.tar "$BUNDLE"`, inspect `tar -tf bundle.tar`, then extract the three expected files into the empty directory. Follow the [restore drill](OPERATIONS_RUNBOOK.md) on a disposable database. Check the storage manifest and replay the current journal using [membership recovery](V1_LIFECYCLE.md). Do not reconnect mail or traffic during a drill. Record recovery time, report integrity and removal of expired accounts.

## Alerts

Set CSI_ALERT_WEBHOOK to a private HTTPS JSON receiver on the API service. The exception filter sends service name, server_error and numeric status only, at most once per minute per process. Store webhook URLs in protected environment files. Keep them out of command lines and logs.

On a separate host, schedule `node scripts/maintenance/uptime.mjs` every five minutes with PUBLIC_APP_URL and CSI_ALERT_WEBHOOK. The independent probe checks the homepage and database readiness, reporting only two booleans and a fixed event and service name. Run with --test and confirm receipt and escalation. Monitor the scheduler itself and failed backup jobs separately. Neither check is active without provisioning.

## Host model

Use the [systemd deployment](OPERATIONS_RUNBOOK.md) for this release. The Compose file is an optional packaging example. It requires prebuilt Linux CSI_API_IMAGE and CSI_WEB_IMAGE images with dependencies and compiled outputs under /app. Build in a clean checkout with no environment files, keys, backups or storage in the image. Use the container API origin at web build time. Provision database roles, migrations, signer, lifecycle volumes, mail and backups separately. Do not use the host cron configuration against an unconfigured container database.
