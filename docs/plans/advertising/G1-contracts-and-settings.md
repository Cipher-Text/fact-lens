# G1: contracts, configuration and the redirect secret

Plan: `docs/plans/advertising.md`, task G1. ADR-070 records the decisions.

## Goal

The shared shapes and settings that the other ad tasks need, in one task that passes before anything else runs.

## Workspaces

`@fact-lens/contracts`, `@fact-lens/config`, `@fact-lens/api` (seed and config only).

## Files

- `packages/contracts/src/ads.ts`: `adSelectionSchema` (the public answer: one ad or `null`; an ad carries `id`, `title`, `imageUrl`, `clickUrl`, `openInNewTab`), `adPlacementInputSchema`, `advertiserInputSchema`, `adCampaignInputSchema`, `adInputSchema` (create and update bodies, with the same format refinements as `adSchema`).
- `packages/contracts/src/configuration.ts`: value schema for `ads.redirect_ttl_minutes` (integer 1 to 60); editable only through `PUT /config/values/:key` once G4 reads it.
- `packages/config/src/index.ts`: `ADS_REDIRECT_SECRET` (optional, at least 32 characters). Add it to `SERVICE_SECRETS` for `api` only.
- `.env.example` (blank entry), `README.md` (one line), `scripts/init-env.mjs` (`GENERATED` list).
- `apps/api/src/seed/data.ts`: the four placements (`ad-top`, `ad-band`, `ad-inset`, `ad-rail`, with names and allowed formats `image`) and the configuration row `ads.redirect_ttl_minutes` = 10.

## What NOT to touch

- No migration: the tables exist (`1761000000007_ads.sql`).
- No controllers or services. G2 and G4 do that.
- The public site.

## Acceptance

1. Contracts tests: an ad without a media asset is refused; an HTML format is refused by the input schema (images only at launch); a campaign whose end is not after its start is refused; the TTL accepts 1 and 60 and refuses 0 and 61.
2. The config package refuses `ADS_REDIRECT_SECRET` shorter than 32 characters and accepts it blank.
3. Seed creates the four placements once (idempotent).

## Verification

```bash
pnpm --filter @fact-lens/contracts build && pnpm --filter @fact-lens/contracts test
pnpm --filter @fact-lens/config test
pnpm --filter @fact-lens/api typecheck
```
