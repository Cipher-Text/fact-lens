# Accounts, sign-in and optional authenticator app

Status: **T1 to T6 are built** (ADR-078, ADR-079). Everything in the plan is built.

Scope: the account, password and sign-in code in `apps/api/src/auth` and the newsroom's Accounts and Your account pages, reviewed as a senior engineer would before adding a way to turn the authenticator app (MFA) on and off.

## 1. What exists today

- Backend-managed accounts (ADR-046): invitation, password (Argon2id), TOTP authenticator, ten recovery codes, 8-hour sessions with rotating refresh tokens, lockout after 5 failures, per-address rate limit.
- An administrator can invite, reissue a link, set roles, turn an account on or off, and set a password (ADR-077). Anyone can change their own password.
- MFA is **mandatory and fixed**: an account cannot become active without a confirmed authenticator, and `signIn` refuses an account without one. The only setting, `OIDC_REQUIRE_MFA`, controls whether *privileged actions* need a session that passed the code step. It does not make the authenticator optional.
- Every access token is issued with `mfa: true` (`SignInService.access`), because today no session can exist without the code step.

## 2. Review findings

Ordered by how much they matter. "Fix" says whether section 3 covers it.

| # | Finding | Where | Severity | Fix |
|---|---|---|---|---|
| 1 | **The code step ignores the account lock.** `verifyAuthenticatorCode` and `verifyRecoveryCode` never read `locked_until`. After five wrong codes the account is marked locked, but someone holding the challenge token can keep guessing codes (bounded only by the per-address limit and the 5-minute challenge). | `sign-in.service.ts` | High | Yes, T1 |
| 2 | **The challenge token is not single use.** The same token can be replayed for code attempts for 5 minutes. With finding 1 fixed, the lock stops the guessing, and a code works only once (its time step is recorded), so a replay after a success fails. Left as it is. | `sign-in.service.ts` | Low | Covered by T1 |
| 3 | **A revoked session does not end its access token.** Password change, admin reset, sign-out and "turn off" end the session and refresh tokens, but an already issued access token (15 minutes) still works, because the guard checks only account status and roles. Disabling an account is covered (status is checked); the other cases are not. | `current-principal.ts` | Medium | Yes, T2 (carry the session id in the token and check it is not revoked) |
| 4 | **`mfa: true` is hard-coded in the access token.** It must become a fact about the session before MFA can be optional, otherwise a password-only session would look like a second-factor one and privileged actions would be open. | `sign-in.service.ts` | Blocker for the MFA option | Yes, T3 |
| 5 | **A wrong current password in "change my password" does not count towards the lockout.** It is audited and rate limited per address only. | `accounts.service.ts` | Low | Yes, T1 |
| 6 | **No self-service MFA management.** A person cannot see whether MFA is on, replace the authenticator, or make new recovery codes. Losing the phone means asking an administrator for a new link, which also forces a password reset. | accounts | Medium (product) | Yes, T4 |
| 7 | **"Reissue link" conflates two problems.** It forces a new password and a new authenticator even when only one was lost. Setting a password (ADR-077) fixes the first case; there is no "reset only the authenticator" for an administrator. | `accounts.service.ts` | Low | Yes, T4 |
| 8 | **The setting name is misleading.** `OIDC_REQUIRE_MFA` predates in-app sign-in (ADR-046) and now means "privileged actions need a second-factor session". | `packages/config` | Low | Keep the name, document it (ADR) |
| 9 | `AccountsService.one()` lists every account to return one. | `accounts.service.ts` | Nit | Optional |
| 10 | The common-password check is a built-in list of about a hundred words (variants, repeats and runs are now refused). | `credentials.ts` | Low | Out of scope |
| 11 | No email provider, so links are passed on by hand. | ADR-063 | Product | Out of scope |

## 3. Proposed design and tasks

### Design

Two separate questions, kept separate:

1. **Policy (administrator control).** Is the authenticator app required for everyone, or can people choose? A runtime setting `auth.mfa_policy` in the `configuration` table: `required` (default, today's behaviour) or `optional`. Changed from the Accounts page by someone with `user.manage` (privileged, so it already needs a second-factor session), audited as `auth.policy_changed`.
2. **Choice (self service).** When the policy is `optional`, a person can turn their own authenticator on or off from Your account.
   - **On:** same enrolment as now (secret, QR, first code, ten recovery codes).
   - **Off:** needs the current password **and** a current code (or a recovery code), then deletes the factor and recovery codes, ends all other sign-ins, and is audited. When the policy is `required` the button is not offered and the API refuses.
   - **Administrator:** can reset one account's authenticator (deletes the factor and recovery codes, ends its sign-ins), and under `optional` can leave an invited person without one.

**Sign-in with no authenticator** (only when the policy is `optional`): the password step completes the sign-in directly, and the session's `mfa` flag is **false**.

**Privileged actions keep their rule.** `OIDC_REQUIRE_MFA` stays as it is (default on): publish, correct, audit, ads, configuration and account administration need `mfa: true`. A person without an authenticator who tries one gets 403 `mfa_required`, and the newsroom explains where to turn it on. So "optional" really means optional for people who do not hold those powers. Setting `OIDC_REQUIRE_MFA=false` is the single deliberate way to remove the rule for the whole deployment.

**Invitations under `optional`:** accepting an invitation sets the password and the account becomes active at once. The authenticator setup is offered, and can be skipped.

### Tasks (one app or package each; critical tasks are done by Claude)

- **T1. Close the lock and replay gaps** (`apps/api`, critical). Check `locked_until` in the code and recovery steps; make the challenge single use (a `jti` recorded in Redis, or a `challenge_used_at` row); count a wrong current password towards the lockout. Tests for each.
- **T2. Tie the access token to its session** (`apps/api`, critical). Put `sid` in the access token, and have `currentPrincipal` refuse a revoked or expired session. Needs one indexed lookup per request (the row is small and keyed by id); measure it, and cache for a few seconds only if needed.
- **T3. Make `mfa` a fact** (`apps/api`, critical). `complete()` takes `secondFactor: boolean`; dev quick sign-in passes true (ADR-064), as today. Add a test that a password-only session is refused on a privileged route.
- **T4. The policy and the choices** (`packages/contracts` first, then `apps/api`, a migration only if the policy is not stored in `configuration`; critical). `auth.mfa_policy` with a validated schema; endpoints `GET/PUT /accounts/policy` (`user.manage`), `POST /me/mfa/enrol`, `POST /me/mfa/confirm`, `DELETE /me/mfa` (current password and a code), `POST /accounts/:id/mfa/reset`; sign-in and invitation changes above.
- **T5. Newsroom screens** (`apps/newsroom`, normal task for Codex after T4). A "Sign-in policy" panel on Accounts, an "Authenticator app" panel on Your account (status, turn on, turn off, new recovery codes), a "Reset authenticator" button per account, and the `mfa_required` message on a refused privileged action.
- **T6. Docs.** One ADR (the policy, the `mfa` fact, why `OIDC_REQUIRE_MFA` keeps its name and meaning), updates to `docs/12-auth-security-and-audit.md` and `docs/22-implementation-status.md`.

Order: T1, T2, T3 can ship on their own and are worth doing even if the MFA option is not wanted. T4 depends on T3. T5 depends on T4.

## 4. Decisions (made)

1. The policy is a **runtime setting** an administrator changes in the newsroom.
2. Under `optional`, people without an authenticator **may not** do privileged actions; the existing rule stays.
3. Turning your own authenticator off needs **the current password and a code**.

## 4a. Done

- **T1:** the code and recovery steps refuse a locked account (`sign-in.service.ts`); a shared `lockout.ts` counts a failure the same way everywhere; a wrong current password in "change my password" counts towards the lockout and a locked account gets 429.
- **T2:** the access token carries `sid`; `currentPrincipal` refuses a token whose sign-in is revoked or over, in the same query as the status and role lookup (one extra `EXISTS` on the primary key, no extra round trip). Tokens without `sid` (external identities, test tokens) are unchanged. `/me` does not send `sid` to the browser.
- **T3:** `complete()` and `access()` take `secondFactor`; the code and recovery steps and the dev sign-in pass `true`. Refresh passes `true` for now, because every sign-in so far passed the code step. **T4 must store the flag on the session (`auth_session.second_factor`, a migration) and have refresh read it**, otherwise a password-only session would gain `mfa` at its first refresh.

## 4b. T4 as built

- **Migration 038:** `auth_session.second_factor` (default true). A password-only session records false; a refresh reads it, so it never upgrades itself.
- **Policy:** `auth.mfa_policy` in `configuration`, read and written only by `MfaPolicyService` (not an editable generic key, so `config.manage` cannot change it). A missing or bad row means `required`. Endpoints: `GET/PUT /accounts/policy` (`user.manage`). Moving to `required` is refused (409 `accounts_without_mfa`) while an active account, other than the dev sign-in accounts, has no confirmed authenticator.
- **Sign-in:** under `optional`, an account without a confirmed authenticator signs in with the password alone; the session has `second_factor = false` and the token has no `mfa` claim, so privileged routes answer 403 `mfa_required`.
- **Invitations:** under `optional`, accepting makes the account active at once; the response has `mfaOptional: true` and still carries the setup, which can be skipped. An administrator may turn an account on without an authenticator under `optional`.
- **Self service** (`/me/mfa`, any signed-in account, rate limited per address): `GET` status; `POST enrol`; `POST confirm` (ten recovery codes, ends all sign-ins); `POST disable` (only under `optional`; needs the current password and a code or a recovery code; wrong proofs count towards the lockout; ends all sign-ins).
- **Administrator:** `POST /accounts/:id/mfa/reset` (only under `optional`, never for oneself; ends the account's sign-ins). Under `required` the way back in is still a new setup link.
- **Tests:** `mfa-policy.test.ts` (9 tests against the database).

## 4c. T5 as built (newsroom)

- **Sign-in:** the password step starts a session when the API answers `signed_in` (a password-only sign-in) instead of treating it as an error.
- **Accounts:** a Sign-in policy panel (confirm before changing; the API's 409 about accounts without an authenticator is shown), and a Reset authenticator button per account, shown only under `optional` for an account that has one.
- **Your account:** an Authenticator app panel: status, Turn on (key, link, first code, recovery codes shown once, then sign in again) and Turn off (password and a code or recovery code; only where the policy allows). Both end by signing the browser out, because the server has ended every sign-in.
- **Invitation setup:** under `optional` a Skip for now button.
- **New recovery codes:** `POST /me/mfa/recovery-codes` (password and a code; ten new codes, the old ones stop working, the person stays signed in) and a button on Your account. The proof check is shared with turning it off (`proveSecondFactor`).
- **QR code:** both setup screens (the invitation setup and Your account) draw the `otpauth://` link as an SVG QR code (`QrCode.tsx`, library `qrcode-generator`, MIT, no dependencies, drawn on the page with no request and no `innerHTML`), with the key and the link still shown. Fixed black on white, because scanners need it whatever the theme. Both codes were decoded from screenshots with macOS Vision and matched the expected link and secret.
- **Admin reset:** checked in the browser: the Reset authenticator button appears only under `optional` for an account that has one, and the account then shows "No authenticator app".
- **Checked by hand in the browser (2026-12-12):** policy change; invite; skip the setup; password-only sign-in; the privileged page's "second factor needed" message; turn on (key, code, recovery codes, sign out); sign in with a code; a replayed code refused; new recovery codes; turn off with a recovery code; password-only sign-in again; account turned off and the policy put back.
- **Privileged pages:** the "second factor needed" message now says what to do and links to Your account.

## 5. Risks

- Optional MFA lowers the security of ordinary accounts. The recommended defaults keep `required` as the default and keep the privileged rule, so a deployment must choose to relax, and the choice is audited.
- T2 adds a database read to every authenticated request. It is a primary-key lookup; the design allows a short cache if measurements say so.
- Turning the authenticator off is the account-takeover path for a stolen password, so it needs a second proof (the code), not the password alone.
