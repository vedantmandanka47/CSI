BEGIN;
ALTER TABLE tasks ADD COLUMN official boolean NOT NULL DEFAULT false;
CREATE TABLE work_files(id uuid PRIMARY KEY,name text NOT NULL,mime text NOT NULL,bytes bytea NOT NULL);
CREATE TABLE work_versions(
 id uuid PRIMARY KEY,series uuid NOT NULL,number integer NOT NULL,
 committee_id uuid NOT NULL REFERENCES committees(id) ON DELETE CASCADE ON UPDATE CASCADE,
 kind text NOT NULL CHECK(kind IN ('guide','template','submission')),
 section text NOT NULL,title text NOT NULL,body text NOT NULL,author uuid NOT NULL,
 task_id uuid REFERENCES tasks(id) ON DELETE CASCADE ON UPDATE CASCADE,
 file_id uuid REFERENCES work_files(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 state text NOT NULL DEFAULT 'draft' CHECK(state IN ('draft','submitted','endorsed','published','returned','retired','superseded','withdrawn')),
 decisions jsonb NOT NULL DEFAULT '[]',created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(series,number)
);
CREATE UNIQUE INDEX current_release ON work_versions(series) WHERE state='published';
CREATE INDEX work_versions_committee_id_kind_idx ON work_versions(committee_id,kind);
CREATE TABLE task_comments(id uuid PRIMARY KEY,task_id uuid NOT NULL REFERENCES tasks(id) ON DELETE CASCADE ON UPDATE CASCADE,
 author uuid NOT NULL,body text NOT NULL,file_id uuid REFERENCES work_files(id) ON DELETE RESTRICT ON UPDATE CASCADE,created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX task_comments_task_id_idx ON task_comments(task_id);
REVOKE ALL ON work_files,work_versions,task_comments FROM csi_app;
GRANT SELECT,INSERT ON work_files,work_versions,task_comments TO csi_app;
GRANT UPDATE(author) ON task_comments TO csi_app;
GRANT UPDATE(author,state,decisions) ON work_versions TO csi_app;
COMMIT;
