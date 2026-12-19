BEGIN;
INSERT INTO roles (code,name,description) VALUES
 ('treasurer','Treasurer','Financial operations'),
 ('mentor','Mentor','Read-only oversight for the incoming term')
ON CONFLICT (code) DO NOTHING;
UPDATE roles SET name='Retired administrator',description='Historical assignment only' WHERE code='admin';
-- Stop rather than choose between multiple incumbents.
DO $$ BEGIN
  IF (SELECT count(*) FROM role_assignments a JOIN roles r ON r.id=a.role_id
      WHERE r.code='president' AND (a.term_end IS NULL OR a.term_end>=now())) > 1
  THEN RAISE EXCEPTION 'Reconcile overlapping or scheduled presidencies before upgrading'; END IF;
END $$;

CREATE TABLE access_revisions (
  version serial PRIMARY KEY,
  actor_id uuid NOT NULL,
  reason varchar(300) NOT NULL,
  policy jsonb NOT NULL,
  changes jsonb NOT NULL,
  created_at timestamptz(6) NOT NULL DEFAULT now()
);
REVOKE UPDATE,DELETE,TRUNCATE ON access_revisions FROM csi_app;
GRANT SELECT,INSERT ON access_revisions TO csi_app;
GRANT USAGE,SELECT ON SEQUENCE access_revisions_version_seq TO csi_app;
COMMIT;
