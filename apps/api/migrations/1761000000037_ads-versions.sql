-- Up Migration

-- Advertising records carry a version, so an edit made from an old copy is refused rather than overwriting a newer
-- change (the same rule as configuration, ADR-067). Each change moves the version on by one.
ALTER TABLE advertiser ADD COLUMN version integer NOT NULL DEFAULT 1;
ALTER TABLE ad_campaign ADD COLUMN version integer NOT NULL DEFAULT 1;
ALTER TABLE ad_placement ADD COLUMN version integer NOT NULL DEFAULT 1;
ALTER TABLE ad ADD COLUMN version integer NOT NULL DEFAULT 1;

-- Down Migration

ALTER TABLE ad DROP COLUMN version;
ALTER TABLE ad_placement DROP COLUMN version;
ALTER TABLE ad_campaign DROP COLUMN version;
ALTER TABLE advertiser DROP COLUMN version;
