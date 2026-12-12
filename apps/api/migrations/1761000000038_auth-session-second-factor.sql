-- Up Migration

-- Whether a sign-in checked a second factor (an authenticator or recovery code). Until now every sign-in did, so the
-- existing rows are true. With the sign-in policy `optional` (docs/plans/account-mfa-options.md, T4) a person may sign
-- in with a password alone; that session records false here, and its access tokens say so (no `mfa` claim), including
-- after a refresh.
ALTER TABLE auth_session ADD COLUMN second_factor boolean NOT NULL DEFAULT true;

-- Down Migration

ALTER TABLE auth_session DROP COLUMN second_factor;
