BEGIN;
ALTER TABLE drive_windows ADD COLUMN plans jsonb NOT NULL DEFAULT '[]',
  ADD COLUMN upi text, ADD COLUMN finish_pending boolean NOT NULL DEFAULT true;
ALTER TABLE users ADD COLUMN membership_expires_at timestamptz;
CREATE UNIQUE INDEX enrollment_normalized ON users(upper(trim(enrollment_no))) WHERE enrollment_no IS NOT NULL;

-- Each application is also the single payment record. State determines how its fee is counted.
CREATE TABLE membership_applications (
  id uuid PRIMARY KEY,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  years integer NOT NULL CHECK (years > 0),
  paise integer NOT NULL CHECK (paise > 0),
  method text NOT NULL CHECK (method IN ('cash','gpay')),
  status text NOT NULL DEFAULT 'awaiting_payment' CHECK (status IN
    ('awaiting_payment','paid','approved','rejected','refund_due','refunded')),
  reference text UNIQUE, received_at timestamptz, decided_at timestamptz, reason text,
  expiry timestamptz, refund_method text CHECK (refund_method IN ('cash','gpay')),
  refund_reference text UNIQUE, refunded_at timestamptz,
  CHECK ((status IN ('paid','approved','refund_due','refunded')) = (received_at IS NOT NULL)),
  CHECK ((received_at IS NULL) = (reference IS NULL)),
  CHECK ((status IN ('approved','rejected','refund_due','refunded')) = (decided_at IS NOT NULL)),
  CHECK ((status = 'approved') = (expiry IS NOT NULL)),
  CHECK ((status = 'refunded') = (refunded_at IS NOT NULL)),
  CHECK ((refunded_at IS NULL) = (refund_reference IS NULL)),
  CHECK ((refunded_at IS NULL) = (refund_method IS NULL))
);
CREATE INDEX membership_applications_user_id_created_at_idx ON membership_applications(user_id,created_at);
CREATE UNIQUE INDEX membership_unresolved ON membership_applications(user_id)
  WHERE status IN ('awaiting_payment','paid','approved');
REVOKE ALL ON membership_applications FROM csi_app;
GRANT SELECT, INSERT ON membership_applications TO csi_app;
GRANT UPDATE(status,reference,received_at,decided_at,reason,expiry,refund_method,refund_reference,refunded_at)
  ON membership_applications TO csi_app;
COMMIT;
