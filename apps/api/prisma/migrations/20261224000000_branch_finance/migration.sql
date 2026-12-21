BEGIN;
CREATE TABLE finance_entries (
  id uuid PRIMARY KEY,
  kind text NOT NULL CHECK(kind IN ('pledge','receipt','income','budget','expense','adjustment')),
  event_id uuid,
  original_id uuid,
  description text NOT NULL,
  paise integer NOT NULL CHECK(paise <> 0 AND (kind='adjustment' OR paise > 0)),
  actor uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','overrun','approved','rejected')),
  decision text, decided_at timestamptz, reviewer uuid, overrun bigint CHECK (overrun > 0),
  receipt bytea, mime text,
  CHECK(kind <> 'expense' OR (receipt IS NOT NULL AND event_id IS NOT NULL)),
  CHECK(kind <> 'budget' OR event_id IS NOT NULL),
  CHECK(kind NOT IN ('receipt','adjustment') OR original_id IS NOT NULL)
);
CREATE INDEX finance_entries_event_id_kind_idx ON finance_entries(event_id,kind);
CREATE UNIQUE INDEX finance_pending_budget ON finance_entries(event_id)
 WHERE kind='budget' AND state='pending';
CREATE TABLE finance_periods (
  id uuid PRIMARY KEY, label text NOT NULL UNIQUE, closed_at timestamptz NOT NULL,
  carry boolean NOT NULL, statement jsonb NOT NULL
);
REVOKE ALL ON finance_entries,finance_periods FROM csi_app;
GRANT SELECT,INSERT ON finance_entries,finance_periods TO csi_app;
GRANT UPDATE(state,decision,decided_at,reviewer,overrun,actor) ON finance_entries TO csi_app;
COMMIT;
