BEGIN;
ALTER TABLE work_versions ADD COLUMN event_id uuid REFERENCES events(id) ON DELETE CASCADE ON UPDATE CASCADE,
 ADD COLUMN category text NOT NULL DEFAULT 'general' CHECK(category IN ('general','report','artwork','photo','reel','video','proposal','letter')),
 ADD COLUMN mentor_access boolean NOT NULL DEFAULT false;
CREATE INDEX work_event_idx ON work_versions(event_id,state);
ALTER TABLE work_files ADD COLUMN expires_at timestamptz;
CREATE INDEX work_expiry_idx ON work_files(expires_at) WHERE expires_at IS NOT NULL;
CREATE TABLE motion_payloads(id uuid PRIMARY KEY REFERENCES work_files(id) ON DELETE CASCADE ON UPDATE CASCADE, bytes bytea NOT NULL);
GRANT SELECT,INSERT,DELETE ON motion_payloads TO csi_app;
GRANT DELETE ON work_files TO csi_app;
GRANT UPDATE(mentor_access,file_id) ON work_versions TO csi_app;
GRANT UPDATE(file_id) ON task_comments TO csi_app;
GRANT UPDATE(poster_url) ON events TO csi_app;
COMMIT;
