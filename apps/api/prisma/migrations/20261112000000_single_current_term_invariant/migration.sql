-- Migration: 20261112000000_single_current_term_invariant
-- TASK-037 / F27: Enforce at most one academic term with is_current = true
CREATE UNIQUE INDEX IF NOT EXISTS "uq_terms_single_current" ON "academic_terms" ("is_current") WHERE "is_current" = true;
