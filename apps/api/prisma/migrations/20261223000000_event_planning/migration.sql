BEGIN;
CREATE TABLE event_plans (
 id uuid PRIMARY KEY, author uuid NOT NULL, committee_id uuid NOT NULL,
 details jsonb NOT NULL, state text NOT NULL DEFAULT 'submitted' CHECK(state IN ('submitted','endorsed','approved','returned')),
 reason text, created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE events
 ADD COLUMN plan_id uuid REFERENCES event_plans(id) ON DELETE RESTRICT ON UPDATE CASCADE,
 ADD COLUMN confirmation text,
 ADD COLUMN registration_url text,
 ADD COLUMN eligibility text,
 ADD COLUMN walk_ins boolean NOT NULL DEFAULT false,
 ADD COLUMN check_in text NOT NULL DEFAULT 'open',
 ADD COLUMN skills text[] DEFAULT ARRAY[]::text[],
 ADD COLUMN completed_steps integer[] DEFAULT ARRAY[]::integer[],
 ADD COLUMN revision integer NOT NULL DEFAULT 0,
 ADD COLUMN outreach boolean NOT NULL DEFAULT false,
 ADD CONSTRAINT event_release CHECK (plan_id IS NULL OR state IN ('draft','cancelled') OR
 (venue_id IS NOT NULL AND confirmation IS NOT NULL AND registration_url IS NOT NULL));
CREATE TABLE event_notices (
 id uuid PRIMARY KEY,event_id uuid NOT NULL REFERENCES events(id) ON DELETE CASCADE ON UPDATE CASCADE,
 user_id uuid REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
 guest_id uuid REFERENCES event_guests(id) ON DELETE CASCADE ON UPDATE CASCADE,
 message text NOT NULL, revision integer NOT NULL, sent boolean NOT NULL DEFAULT false,
 attempt timestamptz, created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(num_nonnulls(user_id,guest_id)=1), UNIQUE(event_id,revision,user_id), UNIQUE(event_id,revision,guest_id)
);
REVOKE ALL ON event_plans,event_notices FROM csi_app;
GRANT SELECT,INSERT ON event_plans,event_notices TO csi_app;
GRANT UPDATE(author,state,reason) ON event_plans TO csi_app;
GRANT UPDATE(attempt,sent) ON event_notices TO csi_app;
COMMIT;
