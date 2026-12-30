-- Up Migration

-- An ad's click link lived ten minutes, so a reader who finished an article and then clicked got "not found" (ADR-084).
-- Only the seeded value is moved: a lifetime someone chose is kept.
UPDATE configuration SET value = '1440'::jsonb, version = version + 1, updated_at = now()
 WHERE key = 'ads.redirect_ttl_minutes' AND scope = 'global' AND value = '10'::jsonb;

-- Down Migration

UPDATE configuration SET value = '10'::jsonb, version = version + 1, updated_at = now()
 WHERE key = 'ads.redirect_ttl_minutes' AND scope = 'global' AND value = '1440'::jsonb;
