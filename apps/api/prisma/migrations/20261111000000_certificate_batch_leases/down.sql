-- Down Migration: 20261111000000_certificate_batch_leases
DROP INDEX IF EXISTS "certificate_batches_status_locked_at_idx";
ALTER TABLE "certificate_batches" DROP COLUMN IF EXISTS "locked_at";
ALTER TABLE "certificate_batches" DROP COLUMN IF EXISTS "locked_by";

