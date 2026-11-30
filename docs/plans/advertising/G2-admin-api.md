# G2: admin API for advertisers, campaigns, placements and ads

Plan: `docs/plans/advertising.md`, task G2. Depends on G1 and G3 (the image check).

## Goal

Editors with `ads.manage` create and change advertisers, campaigns, placements and ads. Every change writes one audit row with a reason. Nothing here is public.

## Workspace

`@fact-lens/api`

## Files

- `apps/api/src/ads/ads.controller.ts` (new): under `/ads`, every route `@RequireCapability('ads.manage')`.
  - `GET|POST /ads/advertisers`, `PUT /ads/advertisers/:id`
  - `GET|POST /ads/campaigns`, `PUT /ads/campaigns/:id`
  - `GET /ads/placements`, `PUT /ads/placements/:id` (name, description, allowed formats; the key never changes)
  - `GET|POST /ads/ads`, `PUT /ads/ads/:id` (includes `categoryIds`, written to `ad_category_target` in the same transaction)
- `apps/api/src/ads/ads.service.ts` (new): the transactions and validation.
- `apps/api/src/app.module.ts`: register the controller and service.

## Rules

- Each write is one transaction: the row, the category targets, and one audit row (`action` like `ad.update`, `previous_state` and `new_state` as JSON text, `reason` required in the body).
- `advertiser` admin fields (contact, email, phone, billing) are returned only by these routes, never by public ones.
- A `PUT` sends the version it was opened at; a stale save is refused with 409 (same rule as `/config/values`).
- An image ad needs a media asset that is `ready` and has `web` in its permitted channels (G3 checks this; G2 calls it).
- Newsroom forms, when G6 builds them, use `onSubmit`.

## What NOT to touch

- The public routes (G4), the redirect (G4), the site (G7).
- Migrations.

## Acceptance

1. Without `ads.manage` every route answers 403; anonymous callers get 401.
2. Creating an ad with a non-web image is refused with a 422 and a reason; no row is written.
3. A campaign's end must be after its start; an ad's target must be `https`.
4. Each successful change writes exactly one audit row with the reason; a refused change writes none.
5. A stale version is refused with 409 and writes nothing.

## Verification

```bash
TEST_DATABASE_URL=postgres://factlens:factlens@localhost:5432/postgres pnpm --filter @fact-lens/api exec vitest run src/ads
pnpm --filter @fact-lens/api typecheck
```
