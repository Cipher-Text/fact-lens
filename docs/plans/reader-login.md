# Plan: reader login (audience accounts)

Status: **draft, not started.** Decisions 1 to 6 need an answer before task RL1. Doc 02 currently lists reader accounts as deferred; this plan would replace that once accepted, with ADR-071.

## Goal

Readers can create an account on the public site and sign in. A signed-in reader can save articles, follow desks and tags, and manage their own details and newsletter preferences. Readers are not staff: they never get editorial capabilities, and a reader's token is never accepted by a staff route, nor a staff token by a reader route.

Source: [docs/02](../02-product-and-platform-scope.md) (reader accounts, deferred), [docs/05](../05-domain-model.md) (newsletter subscribers are not accounts today).

## Current state (checked in the code and docs)

- **Staff sign-in** is inside the API (`docs/plans/auth-in-app.md`): Argon2id passwords, authenticator-app MFA, ES256 access tokens (15 minutes), single-use rotating refresh tokens, and the newsroom holds an encrypted HttpOnly cookie and reaches the API through its own `/api/*` proxy.
- **Public routes** are open by default only where marked `@Public()`; every other route needs a staff bearer token (doc 12).
- **The public site** (`apps/web`) has no sign-in, no session and no account data. Its only server routes are the view beacon, the poll vote, and the ad click (`/api/ads/go`), which proxy to the API.
- **Newsletter** subscribers exist as a planned table, with double opt-in (open item 24). Doc 05 says a subscriber has no login.
- **Email** for account messages is planned through Resend (ADR-063, item 33). It is not built.
- **Consent:** ADR-065 runs analytics without a consent prompt and records the risk. A reader account is personal data and changes that position, so it needs the same legal review.

## Decisions (need an answer before RL1)

1. **Identity.** Recommended: our own accounts with email and password, reusing the staff password primitives (Argon2id, the common-password check), in a separate reader table. No social or third-party login at launch; it adds a provider, a privacy notice and a dependency on someone else's terms.
2. **Second factor for readers.** Recommended: none at launch, with a rate limit on sign-in and a password reset by email. Staff keep MFA. Reader accounts hold no editorial power, so the risk is lower; revisit if a reader can ever post or comment.
3. **Verification and reset.** Recommended: confirm the email address before the first sign-in, and reset passwords by a single-use email link. Both need the email sender (item 33), so this plan's emailing tasks wait for it.
4. **Session.** Recommended: a short access token (15 minutes) and a rotating refresh token in an HttpOnly cookie set on the public site's own domain through a site route, as the newsroom does. Sessions end on sign-out and after 30 days without use.
5. **What a reader stores.** Recommended: email, display name, a password hash, a preferred language, saved articles, followed desks and tags, and newsletter preference. No date of birth, address or phone number. The retention period for a deleted account is a decision for the privacy notice (see item 6).
6. **Privacy and consent.** Recommended: a privacy notice before any account is opened, and an account deletion route that removes the account and its saved data within 30 days. Legal review is required before launch because accounts change ADR-065's position. Analytics for signed-in readers stays first-party and unlinked to the account until that review says otherwise.

## Out of scope (first release)

- Social or third-party sign-in, passkeys, reader MFA, comments and reader-written content, paid subscriptions, and personalised feeds beyond followed desks and tags.
- Reader roles or any capability that touches editorial data.

## Design

- **Separate identity:** a new `reader_account` table, a `reader_session` table, and a `reader_saved_item` table (saved news items) and `reader_follow` table (desks and tags). None of them share rows with staff tables.
- **Separate tokens:** readers get tokens with their own audience (for example `fact-lens-reader`) and their own signing key, set in configuration (`READER_SIGNING_KEY`, owned by the API only). A staff guard rejects a token whose audience is not the staff audience, and the reader guard rejects the reverse. Both get tests.
- **Routes:** `POST /reader/sign-up`, `POST /reader/sign-in`, `POST /reader/refresh`, `POST /reader/sign-out`, `GET /reader/me`, `PUT /reader/me`, `DELETE /reader/me`, `PUT|DELETE /reader/saved/:newsId`, `PUT|DELETE /reader/follows/:kind/:id`. Each is behind a reader guard; anonymous public routes stay as they are.
- **Abuse controls:** sign-up and sign-in are limited per address with the existing fail-closed pattern (Redis refuses when it cannot answer, ADR-058). Sign-up adds a limit per email. Limits are rows in configuration, like the other limits (ADR-067), with floors.
- **Site:** `apps/web` gets a sign-in and sign-up page (Bangla and English strings from `src/i18n/`), a `/api/reader/*` route set that holds the refresh cookie and forwards the access token, and account pages for saved items, follows and deletion. Public pages keep rendering for anonymous readers; the signed-in state only adds the saved and follow controls.
- **Consent wiring:** a reader's account is not used by analytics until the review in decision 6 says it may be.
- **Newsletter:** the newsletter subscriber can be linked to an account, and unsubscribing from either place unsubscribes both (item 24).

## Ordering and ownership

Critical (Claude, one at a time on `main`): the migration, the contracts, the reader guard and token separation, the sign-up and sign-in and their limits, deletion, and every audit or personal-data write. Normal (Codex, if available; otherwise Claude): the site pages and their strings, and the saved and follow controls.

- **RL0 (Claude):** answer decisions 1 to 6; write ADR-071; write the privacy notice draft for legal review; create `docs/plans/reader-login/` with one spec per task.
- **RL1 (Claude, alone):** migration for the reader tables, with Down. Needs `TEST_DATABASE_URL`.
- **RL2 (Claude):** contracts for reader requests and results, the reader token audience, and configuration keys for the limits (with floors). `READER_SIGNING_KEY` in `packages/config`, `.env.example`, the README and the setup script, as AGENTS.md requires.
- **RL3 (Claude):** reader guard, the token separation, and tests that each guard refuses the other's token.
- **RL4 (Claude):** sign-up, sign-in, refresh, sign-out, `me`, and their limits. Tests: a wrong password, a reused refresh token, a locked address, no Redis.
- **RL5 (Claude):** account deletion and the data it removes. Tests: everything the account held is gone, and the audit row keeps only the fact of deletion.
- **RL6 (Codex, after the email sender exists):** verification email and password reset, with single-use links.
- **RL7 (Codex):** saved items and follows, in the API and the site controls.
- **RL8 (Codex):** site sign-in, sign-up, account pages and the `/api/reader/*` routes, in Bangla and English. Browser checks at the test widths.
- **RL9 (Claude):** end-to-end check on a staging database, then docs 02, 05, 12 and 22, and the env matrix.

## Verification

- Token separation: a staff token is refused by reader routes, and a reader token by staff routes.
- Sign-up and sign-in: duplicate email, wrong password, an unverified account, a locked address, and no Redis (refused).
- Refresh: a reused token ends the session and is audited.
- Deletion: every saved and followed row for the account is removed; the audit row records only that a deletion happened.
- Site: anonymous pages unchanged; signed-in controls appear only when the reader is signed in; both languages; the test widths.
- `pnpm check` before any merge.

## Risks

- **Personal data.** Accounts make the site hold personal data for the first time. The privacy notice, the deletion route and the retention rule are required before launch, not after.
- **Consent.** Linking analytics to accounts would change ADR-065's position. It stays unlinked until the review says otherwise.
- **Account takeover.** No second factor at launch. Password rules, rate limits, email reset and session expiry are the controls; revisit if readers can write.
- **Email dependency.** Verification and reset wait for the email sender (item 33). Until then, sign-up cannot verify an address, so accounts stay off in production.
- **Scope creep.** Social login, comments and paid subscriptions are out of scope; each would be its own plan.
