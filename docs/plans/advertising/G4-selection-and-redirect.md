# G4: ad selection and the signed click redirect

Plan: `docs/plans/advertising.md`, task G4. Depends on G1, G2 and G3.

## Goal

The public site gets one ad per placement from the API, and a click leaves through a signed link that the API checks.

## Workspace

`@fact-lens/api`, `@fact-lens/web` (the click route only; the slot wiring is G7).

## Files

- `apps/api/src/ads/ad-selection.ts` (new): pure function `chooseAd(candidates, random)`: weighted choice over eligible ads. Eligible means: placement key matches, ad and campaign are `active`, campaign dates contain now, device matches (`all` or the reader's device), locale matches or is null, categories match or the ad has none.
- `apps/api/src/ads/ads-redirect.ts` (new): `signClick(adId, expiresAt, secret)` and `verifyClick(token, secret, now)`. Token is `base64url(JSON {adId, exp})` + `.` + `base64url(HMAC-SHA256)`. Comparison is constant-time.
- `apps/api/src/ads/ads.public.controller.ts` (new): `@Public() GET /public/ads/:placementKey` and `@Public() GET /ads/go`.
  - Selection: returns `adSelectionSchema`. With `ads.serving` off, returns `{ ad: null }`. The image URL is `/public/media/<mediaId>/card`; the click URL is `/api/ads/go?t=<token>` (the site proxies it).
  - Redirect: rate limit `rate_limit.ad_redirect` per address (fail-closed, as sign-in), flag `ads.redirect` off means 404. Verifies the token and expiry (TTL from `ads.redirect_ttl_minutes`), then reads the ad and campaign from the database and redirects 302 to the stored `target_url`. An inactive ad or campaign answers 404.
- `apps/web/src/app/api/ads/go/route.ts` (new): forwards `t` to the API's `/ads/go` with `redirect: 'manual'`, relays the `Location`, and sends `cache-control: no-store`.
- `apps/api/src/app.module.ts`: register the public controller.

## Rules

- The target address is never taken from the token or the request.
- `ADS_REDIRECT_SECRET` is read only from the config loader, and the redirect refuses to start a link if it is unset.
- Counts are not recorded (ADR-070).

## What NOT to touch

- `ad_event` (no capture until the legal review).
- The site's slot components (G7).

## Acceptance

1. Selection returns only ads that are live, on the matching device, locale and category; weights are respected over many draws (test with a fixed random source).
2. A tampered token, a wrong-secret token, and an expired token are refused with 404 and do not redirect.
3. A valid token redirects to the ad's stored target; changing the stored target changes the redirect.
4. The redirect is rate limited per address; without Redis it is refused (fail-closed).
5. With `ads.serving` off, selection answers `{ ad: null }`.

## Verification

```bash
TEST_DATABASE_URL=postgres://factlens:factlens@localhost:5432/postgres TEST_REDIS_URL=redis://localhost:6379 pnpm --filter @fact-lens/api exec vitest run src/ads
pnpm --filter @fact-lens/web exec vitest run src/app/api/ads
```
