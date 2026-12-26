BEGIN;
ALTER TABLE events ADD COLUMN handover_term uuid, ADD COLUMN transfer_work boolean NOT NULL DEFAULT false, ADD COLUMN files_closed boolean NOT NULL DEFAULT false;
GRANT UPDATE(handover_term,transfer_work,files_closed) ON events TO csi_app;
CREATE TABLE annual_reports(term_id uuid PRIMARY KEY REFERENCES academic_terms(id) ON DELETE CASCADE,summary jsonb NOT NULL);
CREATE TABLE asset_removals(path text PRIMARY KEY);
GRANT SELECT,INSERT ON annual_reports TO csi_app;
GRANT SELECT,INSERT,DELETE ON asset_removals TO csi_app;
GRANT DELETE ON work_versions,task_comments,committee_assets,attendance_rosters TO csi_app;
COMMIT;
