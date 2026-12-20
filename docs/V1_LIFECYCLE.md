# Membership recovery and database operations

## Activation

Apply the lifecycle migration with the database migration owner. Use the restricted runtime role for the API. Set **CSI_LIFECYCLE_DIR** on one always-on API instance to a dedicated, persistent absolute directory outside the web root and the repository. Leave this unset for development servers and isolated restores. The scheduler starts with that API and runs every 15 minutes. Without the directory the scheduler is off and the President sees a stale monitor. The API still checks expiry and recovery deadlines on requests.

The directory holds private database dumps and a minimal erasure journal. Limit directory access to the worker and backup operators. Use encrypted storage and preserve the journal independently of the database being restored. Provide matching PostgreSQL client tools on PATH, database connectivity, working SMTP, PUBLIC_APP_URL and access to the configured PDF storage. The dump is a PostgreSQL custom archive, not an encrypted file. Keep storage backups separate from database backups. Restrict access and apply independent deletion rules to storage copies.

## President controls

Under **Settings → Lifecycle**, review the worker heartbeat, last successful backup and failed operations. A missing heartbeat or a gap over 30 minutes is flagged. A backup older than 26 hours is flagged. Check sanitized lifecycle errors in the API logs. Correct failed transport, database or file access before retry. No external monitoring service is provisioned.

The defaults are reminders at 10, 5 and 1 days, a 10 MB ZIP attachment limit, a daily backup at 02:00 India time and one calendar month of audit identifiers. Changes use the normal reason, preview and revision workflow. Revision zero restores defaults across settings. Disabling the audit link shortens retention on the next cleanup. A later change cannot recover erased data.

## Recovery

Only accounts with an explicit membership expiry enter this process. Legacy accounts need validation. An active Mentor appointment or Treasurer-confirmed renewal delays recovery. A rejected paid renewal starts a fresh seven days from the decision if membership has already expired. Refund completion does not extend the deadline. Renewals preserve history and invalidate the old download. Verify leadership handovers before an officer expires.

The ZIP contains the attendance and achievement summary and existing generated, unrevoked certificate PDFs. The service does not sign or regenerate missing PDFs. A missing or mismatched PDF fails the build and is retried. The member receives the ZIP when small enough and a link to their authenticated dashboard. Failed primary delivery falls back to the verified backup email if available. The download checks identity, holds and deadlines each time. Delivery failures do not extend recovery. Investigate failures before the deadline.

The first successful sweep after the deadline erases the account and ZIP, detaches financial records, retains certificate verification and revocation metadata, and reassigns shared work to an inactive placeholder. File cleanup retries independently. The audit action and time survive redaction. Shared documents, free-text fields and manually exported copies require separate records management. The application cannot recall email attachments.

## Restore procedure

1. Keep traffic, outbound mail and the scheduler off. Use a current journal and a dump less than seven days old. Never replace the journal with a historical copy. Verify that the backup and journal belong to the same environment. If the journal is missing or incomplete, keep the restore isolated.
2. Restore to a fresh local database named `csi_restore_<suffix>` with the original database roles and extensions available. Use `pg_restore --exit-on-error --single-transaction -d <database> <dump>`. Check migration versions, privileges and the redaction function owner. Prepare a private copy of the matching storage tree.
3. Provide the API environment secrets, **CSI_RESTORE_URL** for the isolated local database, **CSI_RESTORE_STORAGE** for its absolute local file copy, and **CSI_LIFECYCLE_DIR** for the current journal. Run `npm run lifecycle:replay` from the repository root. The command revokes restored sessions and reset tokens, replays erasures and removes queued PDFs from the copy. Repeating it is safe. Recovery ZIPs are excluded from dumps and rebuilt on the next scheduled run for eligible members.
4. Reconcile decisions and holds changed since the backup, audit the recovered role assignments, and verify erased records are absent before switching traffic. Only then enable the scheduler and email. A restore may repeat notifications whose delivery happened after the backup.

Run `npm run lifecycle:drill` to test against a temporary loopback-only PostgreSQL cluster. It uses synthetic accounts, rotates a stale dump, restores the current dump, applies deletions twice and verifies a surviving account. It requires PostgreSQL client and server tools.
