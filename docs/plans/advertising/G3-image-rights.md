# G3: image rights for ads

Plan: `docs/plans/advertising.md`, task G3. This changes the rights rule, which is critical (AGENTS.md).

## Goal

An ad image is served to readers only if its rights allow the web and a live ad uses it. The same rule that now serves news images extends to live ads, and nothing else changes.

## Workspace

`@fact-lens/api`

## Files

- `apps/api/src/media/media.service.ts`: `publicFile` gets a third branch (the image is used by an ad whose campaign is `active`, within its dates, and whose ad is `active`), next to the news and tag or contributor branches. The `web` channel and expiry checks stay as they are and apply to all branches.
- `apps/api/src/ads/ads-rights.ts` (new): `assertAdImageCleared(db, mediaAssetId)`, which G2 calls. It refuses unless the asset is `ready`, has `web` in `permitted_channels`, and has no expired rights.
- Tests: `apps/api/src/media/media.test.ts` (or the file that covers `publicFile`), and `apps/api/src/ads/ads-rights.test.ts`.

## Rules

- The comment on `publicFile` says what the rule now allows. Update it in the same change.
- A withdrawn right (expiry passed, or `web` removed) stops serving at the next request, as today.

## What NOT to touch

- The news rules in `apps/api/src/news/validation.ts` (they stay as they are; this task only adds the ad check).
- The variants code.

## Acceptance

1. A ready image with `web` used by an active ad in a live campaign is served at `/public/media/:id/card`.
2. The same image with the campaign ended, the ad inactive, or `web` removed answers 404.
3. An image without `web` cannot be booked (`assertAdImageCleared` refuses).
4. Existing news image tests still pass unchanged.

## Verification

```bash
TEST_DATABASE_URL=postgres://factlens:factlens@localhost:5432/postgres pnpm --filter @fact-lens/api exec vitest run src/media src/ads
```
