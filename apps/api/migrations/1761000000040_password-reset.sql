-- Up Migration

-- A "forgot password" link sent by email (ADR-063). Only the hash of the random token is stored. Used once. The
-- fingerprint of the password it was issued against makes the link stop working once the password changes by any route.
CREATE TABLE auth_password_reset (
  id                   uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  token_hash           text        NOT NULL UNIQUE,
  user_id              uuid        NOT NULL REFERENCES app_user (id) ON DELETE CASCADE,
  password_fingerprint text        NOT NULL,
  expires_at           timestamptz NOT NULL,
  used_at              timestamptz,
  created_at           timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX auth_password_reset_user_idx ON auth_password_reset (user_id);

-- Down Migration

DROP TABLE auth_password_reset;
