# R3a: read `rate_limit.card_generation` on card requests

Plan: `docs/plans/runtime-configuration.md`, task R3. This is the card-request half. The contracts change that hides unwired keys from the newsroom is done separately, after this task.

## Goal

Every card request by a signed-in account counts against `rate_limit.card_generation` (seeded default 20 a minute), with the same mechanics the upload limit already uses (`apps/api/src/media/media.service.ts`, `underUploadLimit`). The limit is read from the `configuration` row on each request, so an edit takes effect on the next request.

## Workspace

`@fact-lens/api`

## Files to edit

- `apps/api/src/cards/card-requests.service.ts`: add the limit check to `request()`.
- `apps/api/src/cards/card-requests.test.ts` (or the test file that builds this service): provide `REDIS_CLIENT` and `VIEWS_OPTIONS` in its test module, and add the new tests.

## Interfaces

- Inject `REDIS_CLIENT` (type `Redis | null`) and `VIEWS_OPTIONS` (type `ViewsOptions`, for the key prefix) into `CardRequestsService`, the same way `MediaService` does. Both are exported from `apps/api/src/analytics/views.service.ts`. `AppModule` already provides them.
- Reuse `countInWindow` and `RateLimitUnavailableError` from `apps/api/src/common/rate-limit.ts`. Do not copy the Redis logic into the card service.
- Reuse `parseConfigValue` from `@fact-lens/contracts` for the stored value. Default when no row exists: `{ limit: 20, windowSeconds: 60 }`.

## Behaviour

- Place the check inside `request()` after the `cards.generation` feature-flag check and before any other query. A card request turned off by the flag does not use up the quota.
- Key: `${redisKeys.prefix}:rl:card_generation:${slot}:${sha256(actor subject)}`, where `slot = Math.floor(Date.now() / 1000 / windowSeconds)`. The subject is hashed, as the upload limit does.
- Every attempt counts, including one that is then refused.
- No Redis client (`null`): no limit, the request goes through (the same as uploads).
- Redis cannot answer (`RateLimitUnavailableError`): refuse with `ServiceUnavailableException` and the message `Card requests are temporarily unavailable. Try again shortly.` This is fail-closed for writes (ADR-058).
- Over the limit: `HttpException` with status 429 and the message `Too many card requests. Try again shortly.`

## What NOT to touch

- `packages/contracts` (shared contracts are critical, owned by Claude).
- `apps/api/src/seed/`, migrations, the configuration controller, and the feature-flag code.
- `apps/api/src/media/`, `apps/api/src/analytics/`, `apps/api/src/search/`: read them, do not change them.
- Any worker code. Do not change the card render path.
- Do not start dev servers or `./run.sh` (ports clash with other runs).

## Acceptance criteria

1. A request over the configured limit returns 429 and writes no `generated_card`, no `media_asset` and no outbox row.
2. The limit value comes from the `rate_limit.card_generation` row: a test edits the row to a limit of 1 and checks the second request is refused.
3. With no Redis client the request goes through as before.
4. With Redis unavailable the request returns 503 and writes nothing.
5. The existing card request tests still pass without changes to their assertions.
6. No new dependencies.

## Verification

Run from the repository root:

```bash
pnpm --filter @fact-lens/api typecheck
TEST_DATABASE_URL=postgres://factlens:factlens@localhost:5432/postgres TEST_REDIS_URL=redis://localhost:6379 pnpm --filter @fact-lens/api exec vitest run src/cards
```

If `TEST_REDIS_URL` does not answer, say so in the final message and run the same command without it; then the Redis tests skip and the final message must say that they were not run.

## Docs

`docs/plans/runtime-configuration.md` (R3). Do not edit other docs; Claude updates the plan after review.

## Final message

Report the files changed, the test output summary, and any test you could not run.
