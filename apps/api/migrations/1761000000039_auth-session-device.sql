-- Up Migration

-- What the browser said it was at sign-in (its User-Agent, cut to 200 characters), so a person can tell their own
-- sign-ins apart on the account page. No address is stored: the audit log keeps only a hash of it.
ALTER TABLE auth_session ADD COLUMN device text CHECK (device IS NULL OR char_length(device) <= 200);

-- Down Migration

ALTER TABLE auth_session DROP COLUMN device;
