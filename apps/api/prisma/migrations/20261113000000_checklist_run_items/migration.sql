-- Migration: 20261113000000_checklist_run_items
-- TASK-038 / F28: Immutable Checklist Run Snapshots & Sign-Off Enforcement

CREATE TABLE IF NOT EXISTS "checklist_run_items" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "run_id" UUID NOT NULL,
    "source_item_id" UUID,
    "title" VARCHAR(255) NOT NULL,
    "description" TEXT,
    "is_completed" BOOLEAN NOT NULL DEFAULT false,
    "completed_at" TIMESTAMPTZ(6),
    "completed_by_id" UUID,
    "assigned_to_id" UUID,
    "order_index" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "checklist_run_items_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "checklist_run_items_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "checklist_runs"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "checklist_run_items_completed_by_id_fkey" FOREIGN KEY ("completed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "checklist_run_items_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS "checklist_run_items_run_id_order_index_idx" ON "checklist_run_items"("run_id", "order_index");
CREATE INDEX IF NOT EXISTS "checklist_run_items_assigned_to_id_idx" ON "checklist_run_items"("assigned_to_id");

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'csi_app') THEN
        GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "checklist_run_items" TO csi_app;
    END IF;
END $$;
