# Plan: runtime configuration (make the editorial settings changeable without a deploy)

Status: **R1 to R6 built and committed (`5f470bb`, `da5ebf6`, `5a2d069`). R7 waits on the retention decisions.** The editable set is the limits that code reads, `config.manage` for all, and the sign-in floor is 20 attempts a minute: all recommended defaults, not explicit answers. Recorded in [ADR-067](../17-architecture-decisions.md). The design is in [doc 21](../21-configuration-and-feature-flags.md).

The gaps listed below are the state before this plan, kept for the record. Each is closed by the task named in brackets.

## Goal

Every value that doc 21 puts in tier 3 (editorial and runtime) can be read and changed by an authorised person in the newsroom, with validation, a reason, an audit row and an outbox event, and without a code deploy. Tier 1 (architecture) and tier 2 (deployment, environment variables) stay as they are.

## Current state (from `docs/22-implementation-status.md` and the code)

- **Built:** the `configuration` and `feature_flag` tables, value schemas per key in `packages/contracts`, and a Configuration screen that edits feature flags and languages only (`config.manage`, MFA, reason, audit).
- **Gap 1, no way to edit most values** [R2, R5]. Closed: `GET` and `PUT /config/values/:key` and the Limits panel.
- **Gap 2, seeded but unread** [R3]. Closed for the five limits code reads. The other four limits and the six AI budgets are not editable until their features read them.
- **Gap 3, hard-coded** [R4]. Closed: sign-in reads `rate_limit.login` under the 20-a-minute floor.
- **Gap 4, flags not wired** [R6]. Closed for `ai.assist` and `ingestion.rss`. Seven flags have no feature yet and are labelled on the Configuration screen.
- **Gap 5, retention.** No `retention.*` rows exist; the policies are open (open questions 4, 9, 10).
- **Not a gap (keep):** deployment settings in `packages/config` (tier 2) are environment variables by design. The poll vote rule and the domain invariants stay in code.

## Decisions (need an answer first)

1. **Which tier-3 values editors may change.** Recommended: rate limits, AI budgets and use-case providers, retention (once decided), and the existing flags. Not the poll vote rule or any domain invariant (doc 21 says these stay code).
2. **Who may change what.** Recommended: one capability `config.manage` for all tier-3 edits, as now. A second, narrower capability for AI budgets is a later step if ops needs it.
3. **Sign-in limit.** Recommended: move the 20-a-minute limit to `rate_limit.login` (so ops can tighten it during an attack) with a floor in code, so no setting can switch sign-in protection off. Confirm the floor value. (Built with 20 a minute, the value the code enforced before; see R4.)

## Design

- **Read path (as built):** `GET /config/values` lists the editable keys (rate limits and AI budgets) with their version. The consumers already read their rows on each request, so no cache is added. The draft's `ConfigService` and cache are dropped: a cache would only add staleness for no gain at this scale. Revisit if a read ever shows up in a hot path.
- **Write path (as built):** `PUT /config/values/:key` (the draft said `/config/:key`; the new path sits beside `/config/flags` and `/config/locales`), `config.manage`, body = `{ value, expectedVersion, reason }`. `expectedVersion` stops a stale tab overwriting a newer change (409 with the current version). The value is checked against its schema in `packages/contracts` (400 with the issues). A change that leaves the value as it was is not audited. Otherwise one transaction moves the version on and writes one audit row with the old and new value and the reason. No outbox event is written, since nothing needs clearing.
- **Newsroom:** the Configuration screen gets a tab per group (limits, AI, retention, flags, languages). Each field shows its schema's range, the current value, the seeded default and the last change. Forms use `onSubmit` (`src/lib/form.ts`). What a person may do comes from the API.
- **Rules that stay in code:** the schema for each key, the floors, and what the value may not go below. The newsroom shows these but cannot override them.
- **Rollout:** a change takes effect on the next read after the cache window (set per key, default 30 seconds). Ops can see the active value in the screen.

## Tasks

- **R1 (Claude): contracts. Done.** Schemas already existed for the rate limits and AI budgets; this adds the floors (rate limit 1 to 100,000 with a window of 1 to 86,400 seconds; AI budget up to 100,000 USD), the editable-key rule, and the update schema with `expectedVersion`. `packages/contracts/src/configuration.test.ts` (6 tests). Contracts: 47 tests pass.
- **R2 (Claude): API read and write path. Done.** `apps/api/src/config/values.controller.ts`, registered in `app.module.ts`. `apps/api/src/config/values.test.ts` (9 tests): list and capability, a valid change with its audit row, an AI budget change, refusals that leave row and audit alone, the 409 for a stale version, no audit for an unchanged value, non-editable keys, missing reason or version, and a non-`config.manage` user. API suite: 366 pass, 21 skipped (the database-gated files need `TEST_DATABASE_URL`, set in these runs).
- **R3: wire the unread limits and budgets. Done (card requests wired; the rest gated).** Codex was refused by the auto-mode classifier when started, so I made this change directly, as CLAUDE.md allows. The spec is `runtime-configuration/R3-card-request-limit.md`.
  - `rate_limit.card_generation` is read on each card request, with the upload limit's mechanics (per account, Redis, fail-closed, 429 past the limit). `card-requests.test.ts` has a test that a limit of 1 refuses the second request.
  - Limits and budgets that no code reads (`ingestion`, `ad_redirect`, `newsletter_subscribe`, `ai`, and all six `ai.use_case.*`) stay seeded but are not editable. The list and the write path refuse them until their endpoint reads them. This is a gate, not a removal: the rows stay in the database, so no migration is needed.
- **R4: sign-in limit. Done.** Sign-in reads `rate_limit.login` in windows set by the row. Floor (contracts, `loginRateLimitSchema`): at most 20 attempts a minute from one address on average. A row that breaks the floor, or is missing, falls back to 20 a minute, so a bad edit cannot loosen sign-in. The seed value changed from 10 per 300 seconds to 20 per 60 seconds, which is what was enforced; the old value would have allowed about 2 attempts a minute. Existing databases seeded before this change keep their old row (the seed does not overwrite), so check `rate_limit.login` on any such database. Tests: `sign-in-limit.test.ts` (the row drives the limit; a row above the floor falls back) and the contracts floor tests. The test hook `attemptsPerMinute` still overrides the limit in tests.
  - Decision 3 (the floor value) is recorded here as 20 a minute, the value the code enforced. It was not answered explicitly.
- **R5: newsroom Configuration screen. Done.** The Configuration page has a Limits panel (`apps/newsroom/src/components/ConfigParts.tsx`): each editable limit shows its current value, and a save sends the value, the version it was opened at and the reason. A stale save (409) refreshes the page. AI budgets are not listed, and the panel says why. Newsroom: 99 tests pass, typecheck and lint clean.
- **R6: wire the flags. Done for the two with a feature; the rest are labelled.** Gated: `ai.assist` (the two AI endpoints answer 409 `ai_disabled` while it is off; nothing is sent outside) and `ingestion.rss` (the worker queues no feed while it is off). Already gated: `analytics.news_views`, `cards.generation`. The seven flags whose feature is not built (`ai.rewrite`, `ingestion.telegram`, `ads.serving`, `ads.redirect`, `newsletter.subscribe`, `analytics.ga4`, `distribution.facebook`) show "No feature reads this flag yet. Turning it on changes nothing." `wiredFeatureFlagKeys` in the contracts lists the ones that are read.
  - **Behaviour change to know about:** all flags start off, so after this change AI suggestions and translation, and feed ingestion, stop until someone turns `ai.assist` and `ingestion.rss` on in each environment, including a local dev setup. Turn them on in the Configuration screen; the reason is recorded in the audit trail.
- **R7 (after decision on retention): retention rows and jobs.** Out of this plan until open questions 4, 9 and 10 are answered.

## Ordering

R1 then R2, alone. R3, R4 and R5 can then run one after another in the main checkout (no parallel worktrees, per the repo's working rule). R6 last. Run `pnpm check` before each merge.

## Verification

- Unit tests per key: schema, floor, default.
- API tests: write path, refusal, audit, outbox, cache clearing (`TEST_DATABASE_URL`).
- A manual check on the staging stack: change a rate limit, confirm the new value applies within the cache window, and that the audit row shows who changed it and why.

## Risks

- **Misconfiguration in production.** Mitigated by schema checks, floors and the reason field, but a bad value that passes the floor can still hurt. The audit row makes it recoverable.
- **Cache staleness.** Up to the window in the cache setting. Acceptable for limits and budgets; not for anything that must take effect at once (none in this plan).
- **Scope creep.** Doc 21 lists many candidate settings. This plan is limited to the gaps above.
