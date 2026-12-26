ALTER TABLE users ADD COLUMN applicant boolean NOT NULL DEFAULT false;
-- Protect legacy pending signups, including those preassigned the member role.
UPDATE users SET applicant = true WHERE status = 'pending';
ALTER TABLE sessions ADD COLUMN second_factor_at timestamptz(6);
CREATE TABLE account_security (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  backup_email citext,
  pending_email citext,
  backup_hash varchar(64),
  backup_expires timestamptz(6),
  setup_hash varchar(64) UNIQUE,
  setup_expires timestamptz(6),
  totp_secret text,
  last_step integer
);
GRANT SELECT, INSERT, UPDATE, DELETE ON account_security TO csi_app;
