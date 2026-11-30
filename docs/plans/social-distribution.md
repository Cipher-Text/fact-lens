# Plan: social distribution (Facebook Page first)

Status: **draft, not started.** Decisions 1 to 4 need an answer before task T0. Nothing is built: no tables, jobs, endpoints or screens exist for this.

## Goal

An editor sends an already-generated photocard or poster from a news item to FactLens's own Facebook Page. The worker publishes it through the Graph API, records the post, and later pulls back basic performance (reach, reactions, clicks) and links it to the news item. Posting is always a deliberate editor action. Nothing posts automatically when an item is published.

Source of the design: [docs/16, Phase 6](../16-implementation-roadmap.md) and [docs/08](../08-ingestion-and-automation.md). Input comes from [card generation](./card-generation.md), which is done.

## Current state (checked in the code)

- Job names `distribution.social_post` and `analytics.facebook_sync` are not in `packages/contracts/src/jobs.ts`. No outbox route exists for them.
- No tables for social posts or their metrics. Migrations stop at the card tables.
- The config flag `distribution.facebook` is listed in `packages/contracts/src/configuration.ts`. Nothing reads it yet.
- The public site's Facebook link (`SITE_SOCIAL_FACEBOOK_URL`) is a display setting only. It posts nothing.
- The worker has no Graph API client, no social credentials, and no storage access. It talks to the API only through `/internal` with the shared token (the worker-to-API rule in `AGENTS.md`).
- Telegram and WhatsApp are not in the design. Telegram is an inbound ingestion source only (docs/08), so it is out of scope here.

## Decisions (need an answer first)

1. **Which channels at launch (Q8).** Recommended: Facebook Page only. X, Instagram and LinkedIn are later and each needs its own connector and review. Telegram and WhatsApp are not planned for posting.
2. **Who may send a post.** Recommended: a new capability `distribution.publish` for editors and desk leads. A card must already be ready, and its source photo's rights must allow the social channel (the same rule as the web channel in `apps/api/src/news/validation.ts`, which is critical and needs a check before merge).
3. **Scheduling.** Recommended: send now, or schedule with the existing scheduled-publish scanner, in a second release. Do not build both in v1.
4. **Insights and retention.** Recommended: keep only daily totals per news item and channel, no per-user data. Keep them under the same retention rule as other performance data (open question 9, ADR-065). This needs legal review before the sync job runs in production.
5. **Meta app and credentials.** Who creates the Meta app, the Page and the System User token, and who owns renewal. The token is a secret that belongs to the worker alone: add it to `SERVICE_SECRETS` for the worker and to the env matrix (`docs/plans/deployment/env-matrix.md`). Nothing else gets it.

## Out of scope (v1)

- Automatic posting on publish, comments and replies, paid boosts, ads, Instagram, X, LinkedIn, Telegram and WhatsApp.
- Editing or deleting posts from FactLens (the Page owner does this on Facebook).
- Optimisation or recommendations from the metrics (phase 6 "advanced campaign analytics" is separate).

## Design

- **Data (migration, one task, runs alone):** `social_post` (id, generated card id, news item id, channel, status `queued`/`posting`/`posted`/`failed`, external post id, attempts, last error, posted at, created by) and `social_post_metric_daily` (social post id, date, reach, reactions, clicks, last synced at). Both have Down sections. A unique constraint on (generated card, channel) for active posts stops the same card going out twice.
- **Request:** `POST /generated-cards/:id/distribute` (API, `distribution.publish`, `@RequireCapability`). In one transaction it inserts a `social_post` in `queued`, an audit event and an outbox event `distribution.requested`. The response is the post row. A repeated click returns the existing row.
- **Fan-out:** `distribution.requested` routes to `distribution.social_post` with `{ socialPostId }`. The schema lives in `packages/contracts/src/jobs.ts`, the route in `apps/worker/src/outbox/routes.ts`.
- **Post (worker):** reads the card's file through `GET /internal/social-posts/:id/inputs` (short-lived URL and caption), calls the Graph API photo endpoint on the Page, then stores the result with `POST /internal/social-posts/:id/posted` (external post id) or `.../failed` (reason). If the job runs again after a successful post, it sees `posted` and stops.
- **Duplicate risk:** the Graph API has no idempotency key. If the response is lost after Facebook accepted the post, a retry could post twice. Mitigation: before a retry, the job checks the Page's recent posts for the card's marker in the caption; if it finds one, it records that post and does not post again. Verify this in a sandbox Page before launch.
- **Metrics (worker):** `analytics.facebook_sync` runs on a schedule. It reads Page and post insights for posts in `posted`, checkpointed by post id and date, and writes daily rows through `/internal`. Insights are read-only; a failed sync retries without changing posts.
- **Newsroom:** on a card in the news item, a "Send to Facebook" action (hidden unless the API says the user may, and unless the flag `distribution.facebook` is on), with a status per post and the Facebook link once posted. Newsroom rules apply: no duplicated permission logic, form via `onSubmit`.
- **Public site:** nothing changes. Posts are not shown on the site.

## Ordering and ownership

Critical (Claude): the migration, the contracts, the API endpoints and capability, the rights check, the worker boundary and the secret handling. Normal (Codex): the Graph client and its tests against recorded responses, the metrics job, and the newsroom panel.

- **T0 (Claude):** answer decisions 1 to 5. Write ADR-067 (social posting goes through the worker and the API, with no other path) and the retention note for insights.
- **T1 (Claude, alone):** migration for `social_post` and `social_post_metric_daily`. Needs `TEST_DATABASE_URL`.
- **T2 (Claude):** contracts (both jobs, the outbox event), and the config entries for the Page id and the token. Must pass before anything below.
- **T3 (Claude):** API endpoints, capability, rights check, audit, outbox. Tests for the duplicate click and for a card whose rights forbid social.
- **T4 (Codex):** Graph client in the worker, with recorded responses and no network in tests. Covers errors, rate limits and the duplicate check.
- **T5 (Codex):** `distribution.social_post` processor and the outbox route, using the T4 client and the internal endpoints.
- **T6 (Codex):** `analytics.facebook_sync` job and its daily rollup.
- **T7 (Codex):** newsroom action and status, behind the flag.
- **T8 (Claude):** end-to-end check on a sandbox Page: a post, a retry after a forced failure, a repeated click, an insights sync. Then the env matrix and `docs/22-implementation-status.md`.

## Verification

- Unit: the Graph client against recorded responses; the processor's retry and duplicate path; the API's repeat-click and rights refusal.
- Database tests (`TEST_DATABASE_URL`): the unique constraint and the migration's Down section.
- Sandbox: one real post to a test Page, one forced failure and retry, one insights sync. Recorded in `docs/plans/social-distribution/results/`.
- Before merge: `pnpm check`.

## Risks

- **Meta review:** publishing and reading Page insights need app permissions that can require Meta's review before they work for a real Page. The timeline depends on that review, not on this code. Check the current permission names and review rules in Meta's documentation before T0.
- **Duplicate posts** (see Design).
- **Token expiry:** a lapsed token stops posting silently unless the job marks the post `failed` with the reason and an alert fires (observability, pending item 19).
- **Legal:** the insights rollup is performance data about readers' reactions, so it sits under the same consent and retention review as analytics (ADR-065).
