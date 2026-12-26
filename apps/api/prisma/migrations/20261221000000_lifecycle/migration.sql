BEGIN;
CREATE TABLE member_recovery(user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,expiry timestamptz NOT NULL,deadline timestamptz NOT NULL,zip bytea,delivered boolean NOT NULL DEFAULT false);
CREATE TABLE lifecycle_jobs(key text PRIMARY KEY,completed timestamptz,attempt timestamptz NOT NULL,failed boolean NOT NULL DEFAULT false);
CREATE TABLE erasures(id uuid PRIMARY KEY,erased_at timestamptz NOT NULL,files jsonb NOT NULL);
GRANT SELECT,INSERT,UPDATE,DELETE ON member_recovery,lifecycle_jobs,erasures TO csi_app;
-- Only the constrained erasure routine can redact audit details. Action, time and row count remain immutable.
CREATE FUNCTION redact_erased_member(subject uuid, keep_link boolean) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM erasures WHERE id=subject) OR EXISTS(SELECT 1 FROM users WHERE id=subject)
 THEN RAISE EXCEPTION 'Expected erased account'; END IF;
 ALTER TABLE audit_log DISABLE TRIGGER audit_log_immutable_trigger;
 UPDATE audit_log SET before_json=NULL,after_json=NULL,ip=NULL,
 actor_id=CASE WHEN actor_id=subject AND NOT keep_link THEN NULL ELSE actor_id END,
 target_id=CASE WHEN target_id=subject AND NOT keep_link THEN NULL ELSE target_id END
 WHERE actor_id=subject OR target_id=subject OR before_json::text LIKE '%'||subject::text||'%' OR after_json::text LIKE '%'||subject::text||'%';
 ALTER TABLE audit_log ENABLE TRIGGER audit_log_immutable_trigger;
END $$;
REVOKE ALL ON FUNCTION redact_erased_member(uuid,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION redact_erased_member(uuid,boolean) TO csi_app;
-- Older sign-in failures can contain an email but no actor or target ID.
CREATE FUNCTION scrub_deleted_contact() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path FROM CURRENT AS $$
BEGIN
 IF OLD.membership_expires_at IS NOT NULL AND EXISTS(SELECT 1 FROM erasures WHERE id=OLD.id) THEN
   ALTER TABLE audit_log DISABLE TRIGGER audit_log_immutable_trigger;
   UPDATE audit_log SET before_json=NULL,after_json=NULL,ip=NULL
     WHERE position(lower(OLD.email::text) in lower(before_json::text))>0
        OR position(lower(OLD.email::text) in lower(after_json::text))>0;
   ALTER TABLE audit_log ENABLE TRIGGER audit_log_immutable_trigger;
   UPDATE announcements SET actor_id='00000000-0000-4000-8000-000000000005' WHERE actor_id=OLD.id;
   UPDATE access_revisions SET
     actor_id=CASE WHEN actor_id=OLD.id THEN '00000000-0000-4000-8000-000000000005'::uuid ELSE actor_id END,
     changes=replace(changes::text,OLD.id::text,'00000000-0000-4000-8000-000000000005')::jsonb,
     policy=jsonb_set(policy,'{rules}',coalesce((SELECT jsonb_agg(rule) FROM jsonb_array_elements(policy->'rules') rule WHERE rule->>'subject' IS DISTINCT FROM OLD.id::text),'[]'::jsonb))
     WHERE actor_id=OLD.id OR changes::text LIKE '%'||OLD.id::text||'%' OR policy::text LIKE '%'||OLD.id::text||'%';
 END IF;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION scrub_deleted_contact() FROM PUBLIC;
CREATE TRIGGER scrub_deleted_contact AFTER DELETE ON users FOR EACH ROW EXECUTE FUNCTION scrub_deleted_contact();
DO $$ BEGIN
 EXECUTE format('ALTER FUNCTION redact_erased_member(uuid,boolean) SET search_path=pg_catalog,%I,pg_temp', current_schema());
 EXECUTE format('ALTER FUNCTION scrub_deleted_contact() SET search_path=pg_catalog,%I,pg_temp', current_schema());
END $$;
COMMIT;
