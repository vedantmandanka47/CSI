BEGIN;
ALTER TABLE users ADD COLUMN notice_email boolean, ADD COLUMN notice_feed boolean;
ALTER TABLE membership_applications ADD COLUMN renewal boolean NOT NULL DEFAULT false;
DROP INDEX membership_unresolved;
CREATE UNIQUE INDEX membership_unresolved ON membership_applications(user_id)
 WHERE status IN ('awaiting_payment','paid');
CREATE UNIQUE INDEX membership_first_approval ON membership_applications(user_id)
 WHERE status='approved' AND renewal=false;
CREATE TABLE announcements(
 id uuid PRIMARY KEY, title text NOT NULL, body text NOT NULL,
 audience text NOT NULL CHECK (audience IN ('all','core','subcore','treasurer','vp','mentor','faculty','member')),
 actor_id uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL, withdrawn_at timestamptz,
 CHECK(expires_at>created_at)
);
CREATE INDEX announcements_audience_expires_at_idx ON announcements(audience,expires_at);
REVOKE ALL ON announcements FROM csi_app;
GRANT SELECT, INSERT ON announcements TO csi_app;
GRANT UPDATE(withdrawn_at) ON announcements TO csi_app;
COMMIT;
