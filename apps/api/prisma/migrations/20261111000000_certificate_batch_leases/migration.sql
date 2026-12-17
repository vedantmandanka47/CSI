-- Migration: 20261111000000_certificate_batch_leases
-- TASK-029 / F22: Durable Distributed Worker Ownership & Leases for Certificate Batch Processor
-- Adds locked_by and locked_at columns to certificate_batches with index for concurrency control

ALTER TABLE "certificate_batches" ADD COLUMN IF NOT EXISTS "locked_by" VARCHAR(100);
ALTER TABLE "certificate_batches" ADD COLUMN IF NOT EXISTS "locked_at" TIMESTAMPTZ(6);

CREATE INDEX IF NOT EXISTS "certificate_batches_status_locked_at_idx" ON "certificate_batches"("status", "locked_at");

