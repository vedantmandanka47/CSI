BEGIN;
ALTER TABLE events ADD COLUMN awards_enabled boolean NOT NULL DEFAULT false,
 ADD COLUMN awards_started boolean NOT NULL DEFAULT false,
 ADD CONSTRAINT awards_locked CHECK (NOT awards_started OR awards_enabled);
GRANT UPDATE(awards_enabled,awards_started) ON events TO csi_app;
CREATE TABLE award_seals(fingerprint text PRIMARY KEY,status text NOT NULL DEFAULT 'valid' CHECK(status IN ('valid','replaced','revoked')));
CREATE TABLE awards (
 id uuid PRIMARY KEY,event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE ON UPDATE CASCADE,
 subject uuid NOT NULL,guest boolean NOT NULL,late boolean NOT NULL DEFAULT false,
 stage text NOT NULL DEFAULT 'waiting' CHECK(stage IN ('waiting','design','leadership','approved','issued','revoked')),
 version int NOT NULL DEFAULT 0,draft bytea,pdf bytea,fingerprint text UNIQUE REFERENCES award_seals(fingerprint),
 delivered boolean NOT NULL DEFAULT false,attempt timestamptz,
 UNIQUE(event_id,subject,guest)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON awards TO csi_app;
GRANT SELECT,INSERT ON award_seals TO csi_app;
GRANT UPDATE(status) ON award_seals TO csi_app;
CREATE SEQUENCE late_award_notice;
GRANT USAGE ON SEQUENCE late_award_notice TO csi_app;
CREATE FUNCTION queue_late_award() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE notice_id int;
BEGIN
 IF NEW.status='verified' AND EXISTS(SELECT 1 FROM events WHERE id=NEW.event_id AND awards_started) THEN
 INSERT INTO awards(id,event_id,subject,guest,late) VALUES(gen_random_uuid(),NEW.event_id,NEW.subject_id,NEW.subject_type='guest',true)
 ON CONFLICT DO NOTHING;
 IF FOUND THEN
 notice_id := -nextval('late_award_notice');
 INSERT INTO event_notices(id,event_id,user_id,message,revision)
 SELECT gen_random_uuid(),NEW.event_id,a.user_id,'Late certificate task for '||e.title||'. Open Certificates to prepare the PDF.',notice_id
 FROM role_assignments a JOIN roles r ON r.id=a.role_id LEFT JOIN committees c ON c.id=a.committee_id JOIN events e ON e.id=NEW.event_id
 JOIN users u ON u.id=a.user_id WHERE (r.code='president' OR (c.code='graphics' AND r.code IN ('core','committee','subcore')))
 AND u.status='active' AND (u.membership_expires_at IS NULL OR u.membership_expires_at>now())
 AND a.term_start<=now() AND (a.term_end IS NULL OR a.term_end>now()) ON CONFLICT DO NOTHING;
 END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER attendance_awards AFTER INSERT OR UPDATE OF status ON attendance_records FOR EACH ROW EXECUTE FUNCTION queue_late_award();
COMMIT;
