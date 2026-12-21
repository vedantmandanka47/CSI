BEGIN;
ALTER TABLE attendance_records ADD COLUMN list_mismatch boolean NOT NULL DEFAULT false;
ALTER TABLE event_guests ADD COLUMN pass_hash text UNIQUE,
 ADD COLUMN pass_issued timestamptz, ADD COLUMN pass_expires timestamptz;
CREATE TABLE attendance_rosters (
 event_id uuid PRIMARY KEY REFERENCES events(id) ON DELETE CASCADE ON UPDATE CASCADE,
 identities jsonb NOT NULL DEFAULT '[]', fields text[] NOT NULL DEFAULT ARRAY['name']::text[],
 revision integer NOT NULL DEFAULT 0
);
GRANT SELECT,INSERT,UPDATE,DELETE ON attendance_rosters TO csi_app;
COMMIT;
