# Plan: advertising (Epic G)

Status: **G1 to G4 committed (`f59661c`), G6 and G7 committed (`0bf0f6a`). G8: the chain is checked by the API and site test suites; there is no staging environment (ADR-072), so a check on a real host is still open; the docs are updated.** G6 covers the newsroom Advertising page: creating and editing advertisers, campaigns, placements and ads. Advertiser editing (`24c3f4e`), campaign editing (`4884856`) and ad editing (`d4fa006`) came after G8. Ads have a section picker (none ticked means every section); sections archived since an ad was saved are kept on it. The recommended defaults were used for decisions 1 to 7 (recorded in ADR-070). G5 (event capture) is removed: ADR-070 keeps no counts until the legal review under ADR-065 sets a period. Per-task specs are in `docs/plans/advertising/`.

## Goal

Advertisers book placements on the public site. An operator creates advertisers, campaigns, placements and ads in the newsroom. The public site asks the API which ad to show in each slot, and a reader's click goes through a signed redirect that the API checks before it sends the reader on. Ads stay separate from the editorial workflow (doc 05): an ad is never a news item relation and never changes a news item's state.

Source: [docs/20, Epic G](../20-phase-1-backlog.md), [docs/05](../05-domain-model.md) (advertising paragraph), [docs/02](../02-product-and-platform-scope.md).

## Current state (checked in the code)

- **Tables exist** (`apps/api/migrations/1761000000007_ads.sql`): `advertiser`, `ad_campaign`, `ad_placement`, `ad`, `ad_category_target`, `ad_event`, with checks for status, formats, dates, `http(s)` targets, and `html` or `media_asset_id` per format.
- **Contracts exist** (`packages/contracts/src/ads.ts`): advertiser, admin advertiser (with contact and billing), campaign, placement, ad and the event input.
- **No endpoints, no selection logic, no event capture, no redirect.** `ads.serving` and `ads.redirect` flags exist and are not read. `rate_limit.ad_redirect` is seeded and not read (not editable, runtime-configuration plan).
- **Public site:** `apps/web/src/content/ads.ts` holds four mock bookings for the slots `ad-top`, `ad-band`, `ad-inset` and `ad-rail`. `AdSlot` renders them at each width, with local SVG files. Nothing calls the API.
- **Newsroom:** no advertising screens. The capability `ads.manage` exists.
- **Consent:** ADR-065 runs analytics without a consent prompt and records the legal risk. Ad impression and click capture is third-party-relevant tracking, so it sits under the same open review.

## Decisions (need an answer before G1)

1. **Creative types at launch.** Recommended: image creatives only. HTML creatives (the `html` format) are a script-injection surface; they stay out until a separate review.
2. **Impression and click capture.** Recommended: count impressions and clicks per ad and day, and store no IP address and no user agent. The `ad_event` table has `ip_hash` and `user_agent` columns; the recommendation leaves them empty. This needs the legal review under ADR-065 before any count is kept. Until then, no event is written, and the newsroom shows no numbers.
3. **Targeting at launch.** Recommended: weighted rotation within a placement, with the device, locale and category targets the tables already hold. No audience or behavioural targeting.
4. **Placement keys.** Recommended: the four slots the site already has (`ad-top`, `ad-band`, `ad-inset`, `ad-rail`), each seeded as an `ad_placement`. A new placement is a row, but a new slot also needs site layout code, because the sizes for each slot are in `AdSlot.tsx`. Moving those sizes into placement data is out of scope for this release.
5. **Who runs it.** Recommended: `ads.manage` for advertisers, campaigns, placements and ads. It is separate from editorial capabilities, so an editor cannot change a booking. Who holds it (sales or ops) is your call.
6. **Redirect secret.** Recommended: a new secret `ADS_REDIRECT_SECRET` (32+ characters), owned by the API only, and added to `SERVICE_SECRETS` for the API and to the env matrix. Signed redirect tokens expire after a set time, held in the configuration value `ads.redirect_ttl_minutes` (default 10, floor 1 to 60, editable once read, per the runtime-configuration plan), so a copied link stops working. The secret is also added to `packages/config`, `.env.example` (blank), the README and the generated-secrets list in `scripts/init-env.mjs`, as AGENTS.md requires.
7. **Retention of ad counts.** Recommended: nothing is kept until the legal review in decision 2 sets a period. The period then becomes a configuration rule, `retention.ad_event`, as doc 21 asks for retention. Until then no counts exist to retain.

Also to confirm, not blocking: billing is out of scope. `budget` stays a record for the operator, and no invoices or payments are made. Campaigns are switched on and off by dates and status; spend is not tracked against the budget in this release.

## Out of scope (first release)

- Billing, invoices, payments, and automatic budget pacing.
- HTML creatives (decision 1), audience or behavioural targeting, and third-party ad networks or tags.
- Advertiser self-service login. Advertisers get no account; the newsroom enters their bookings.
- Click fraud scoring. Rate limits (`rate_limit.ad_redirect`) are the only control in this release.

## Design

- **Selection:** `GET /public/ads/:placementKey?locale=&category=&device=` returns one ad for the placement, or an empty answer. It chooses among ads whose campaign is `active`, within its dates, whose placement, device, locale and category match, by weight. The response holds the image URL (a derivative of an asset with rights for the web) and a signed click URL. It never exposes the target URL directly.
- **Redirect:** `GET /ads/go?t=<token>` verifies the HMAC and the expiry (from `ads.redirect_ttl_minutes`), applies `rate_limit.ad_redirect` per address, checks `ads.redirect`, optionally records a click (decision 2), and sends the reader to the target. Only `https` targets were stored, and that check runs again here.
- **Flags:** `ads.serving` gates the selection endpoint; when off, the site shows the placeholder that it shows today. `ads.redirect` gates the redirect.
- **Newsroom:** Advertising screens (advertisers, campaigns, placements, ads with an image preview and a link check), each change audited with a reason. Gated by `ads.manage`. Forms use `onSubmit` (`src/lib/form.ts`), not form `action`, so a failed save keeps what was typed (AGENTS.md).
- **Rights:** an ad's image is a media asset. It needs its own permitted channel (`web`), so an editor's photo cannot be used in an advertisement by accident. This extends the rights rule in `apps/api/src/news/validation.ts`, which is critical and needs its own check.
- **Site:** `AdSlot` keeps its layout and sizes. Its data comes from the API, and it keeps the placeholder when the API has no ad or the flag is off. It requests the ad on the server, so the page stays cacheable.
- **Caching and events:** selection and redirect read their settings on each request, as the other runtime configuration does, so no cache is cleared when an ad changes and no outbox event is written. If caching is added later, the ad change needs an outbox event: its schema in `packages/contracts/src/jobs.ts` and a route in `apps/worker/src/outbox/routes.ts`, or the dispatcher parks it (AGENTS.md).

## Ordering and ownership

Critical (Claude, one at a time on `main`): the migration changes (if any), contracts, `ads.manage` checks, the redirect and its HMAC, the rights change, and every audit write. Normal (Codex, if available; otherwise Claude): the selection logic's tests, the newsroom screens, and the site wiring.

- **G0 (Claude):** answer decisions 1 to 7, record the decisions in an ADR (the next free number after ADR-069 is ADR-070), and note the legal review of decision 2. Create `docs/plans/advertising/` and write one spec file per task before that task starts, as the plans README requires.
- **G1 (Claude):** contracts for selection, the redirect token, the placement keys and the TTL. Config entries for `ads.serving`, `ads.redirect`, `rate_limit.ad_redirect` (editable once read, per the runtime-configuration plan) and `ads.redirect_ttl_minutes`. The `ADS_REDIRECT_SECRET` setting goes into `packages/config`, `.env.example`, the README and `scripts/init-env.mjs`. Must pass before anything else.
- **G2 (Claude):** API CRUD for advertisers, campaigns, placements and ads, behind `ads.manage`, with audit rows and validation. Seed the four placements.
- **G3 (Claude):** rights change so an ad image needs the `web` channel, with tests.
- **G4 (Claude):** selection endpoint and the signed redirect, behind the two flags, with `rate_limit.ad_redirect`.
- **G5 (Codex, or Claude): event capture,** only if decision 2 allows it. Otherwise this task is removed.
- **G6 (Codex): newsroom screens** for the four entities, with image preview and a link check.
- **G7 (Codex): site wiring.** `AdSlot` reads the API on the server, keeps the placeholder fallback, and the tests cover the fallback and each device size.
- **G8 (Claude):** end-to-end check on a staging database, then `docs/20` (Epic G), `docs/22`, doc 05 and the env matrix.

## Verification

- API: selection by placement, device, locale and category; weights; expired and inactive campaigns are skipped; a missing ad returns the empty answer; a tampered, expired or wrong-secret token is refused; `https`-only targets; `ads.manage` refusal; one audit row per change.
- Redirect: rate limit applies; both flags off means no redirect. A changed `ads.redirect_ttl_minutes` applies to the next link; a value outside its floor is refused.
- Newsroom forms: a failed save keeps what was typed.
- Site: placeholder shown with the flag off and with no ad; the image comes from a derivative, never an original.
- Browser check at the test widths for each slot (the existing `AdSlot` test widths).
- `pnpm check` before any merge.

## Risks

- **Consent and tracking.** Clicks and impressions are the part most likely to need consent in some regions. Decision 2 keeps the stored data to counts. The legal review is the gate, not the code.
- **Malicious creatives and links.** Image-only creatives, `https`-only targets and the signed redirect limit this. A link checker can only check reachability, not intent; an advertiser's own bookings are reviewed by a person before going live.
- **Empty slots.** With no bookings, readers see placeholders. Acceptable at launch; the sales side must have bookings before the slots carry revenue.
- **Editorial independence.** Ads must never change a news item. The plan keeps them out of the editorial workflow and out of the news item tables.
