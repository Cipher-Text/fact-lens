import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateKeyPair } from 'jose';
import { startTestApp } from '../test-harness';
import { codeAt, stepAt } from './totp';
import type { SignInOptions } from './sign-in.options';

const adminUrl = process.env.TEST_DATABASE_URL;
const PASSWORD = 'a long and uncommon phrase';

/** The authenticator policy, signing in with a password alone where it is allowed, and each person's own choice. */
describe.skipIf(!adminUrl)('authenticator policy (database)', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;

  beforeAll(async () => {
    const keys = await generateKeyPair('ES256');
    const options: SignInOptions = {
      privateKey: keys.privateKey, publicKey: keys.publicKey, issuer: 'https://api.test/', audience: 'fact-lens-api',
      encryptionKey: randomBytes(32), secureCookies: false, attemptsPerMinute: 100000, newsroomUrl: 'https://newsroom.test/',
    };
    t = await startTestApp(adminUrl!, { signIn: options });
  });
  afterAll(() => t?.close());

  const json = (res: { json: () => unknown }) => res.json() as any;
  const now = () => stepAt(Math.floor(Date.now() / 1000));
  const policy = (value: string) => t.call({ method: 'PUT', url: '/accounts/policy', body: { policy: value } });
  const as = (token: string, method: 'GET' | 'POST', url: string, payload?: unknown) =>
    t.app.inject({ method, url, payload: payload as object | undefined, headers: { authorization: `Bearer ${token}` } });
  /** A code for now. The recorded step is cleared first, because a test signs in more often than the clock moves on a step. */
  const freshCode = async (secret: string, email: string) => {
    await t.db.pool.query(`UPDATE mfa_factor SET last_used_step = NULL WHERE user_id = (SELECT id FROM app_user WHERE email = $1)`, [email]);
    return codeAt(secret, now());
  };
  const signIn = (email: string) => t.anonymous('POST', '/auth/sign-in', { email, password: PASSWORD });

  /** Invites and accepts. Returns the id and what the setup screen would show. */
  async function accepted(email: string, roleKeys = ['admin']) {
    const made = await t.call({ method: 'POST', url: '/accounts/invitations', body: { email, displayName: 'Person', roleKeys } });
    expect(made.status).toBe(201);
    const res = await t.anonymous('POST', '/auth/invitations/accept', { token: String(made.body.link).split('#token=')[1], password: PASSWORD });
    expect(res.statusCode, res.body).toBe(200);
    return { id: made.body.userId as string, ...json(res) };
  }

  it('is required by default, and only user.manage can read or change it', async () => {
    expect((await t.call({ method: 'GET', url: '/accounts/policy' })).body).toEqual({ policy: 'required' });
    expect((await t.call({ method: 'GET', url: '/accounts/policy', roles: ['reporter'] })).status).toBe(403);
    expect((await t.call({ method: 'PUT', url: '/accounts/policy', roles: ['reporter'], body: { policy: 'optional' } })).status).toBe(403);
    expect((await policy('maybe')).status).toBe(400);
  });

  it('under required, an account with no authenticator cannot sign in', async () => {
    const made = await accepted('required-first@example.org');
    expect(made.mfaOptional).toBe(false);
    expect((await signIn('required-first@example.org')).statusCode).toBe(401);
  });

  it('under optional, an accepted invitation is active at once and signs in with the password alone', async () => {
    expect((await policy('optional')).body).toEqual({ policy: 'optional' });
    const made = await accepted('nomfa@example.org');
    expect(made.mfaOptional).toBe(true);
    const res = await signIn('nomfa@example.org');
    expect(res.statusCode, res.body).toBe(200);
    expect(json(res).status).toBe('signed_in');
  });

  it('keeps a password-only session out of privileged actions, also after a refresh', async () => {
    const res = await signIn('nomfa@example.org');
    const token = json(res).accessToken as string;
    expect((await as(token, 'GET', '/news')).statusCode).toBe(200);
    const denied = await as(token, 'GET', '/accounts');
    expect(denied.statusCode).toBe(403);
    expect(json(denied).error.details.reason).toBe('mfa_required');
    const flags = await t.db.pool.query(`SELECT second_factor FROM auth_session ORDER BY created_at DESC LIMIT 1`);
    expect(flags.rows[0].second_factor).toBe(false);
    const cookie = String((res.headers['set-cookie'] as string).split(';')[0]);
    const refreshed = await t.app.inject({ method: 'POST', url: '/auth/refresh', headers: { cookie } });
    expect(refreshed.statusCode).toBe(200);
    expect((await as(json(refreshed).accessToken, 'GET', '/accounts')).statusCode).toBe(403);
  });

  it('lets a person turn the authenticator on, which ends their sign-ins and asks for a code next time', async () => {
    const token = json(await signIn('nomfa@example.org')).accessToken as string;
    expect(json(await as(token, 'GET', '/me/mfa'))).toEqual({ enabled: false, policy: 'optional', canTurnOff: false });
    const started = json(await as(token, 'POST', '/me/mfa/enrol'));
    expect(started.otpauthUrl).toMatch(/^otpauth:\/\//);
    expect((await as(token, 'POST', '/me/mfa/confirm', { code: '000000' })).statusCode).toBe(400);
    const done = await as(token, 'POST', '/me/mfa/confirm', { code: codeAt(started.secret, now()) });
    expect(done.statusCode, done.body).toBe(200);
    expect(json(done).recoveryCodes).toHaveLength(10);
    expect((await as(token, 'GET', '/me/mfa')).statusCode).toBe(401);
    const second = json(await signIn('nomfa@example.org'));
    expect(second.status).toBe('mfa_required');
    const full = await t.anonymous('POST', '/auth/mfa', { challengeToken: second.challengeToken, code: await freshCode(started.secret, 'nomfa@example.org') });
    expect(full.statusCode, full.body).toBe(200);
    expect((await as(json(full).accessToken, 'GET', '/accounts')).statusCode).toBe(200);
    // Kept for the next steps.
    (globalThis as any).__mfa = { secret: started.secret, recovery: json(done).recoveryCodes as string[] };
  });

  it('makes new recovery codes with the password and a code, and the old codes stop working', async () => {
    const { secret, recovery } = (globalThis as any).__mfa as { secret: string; recovery: string[] };
    const challenge = json(await signIn('nomfa@example.org')).challengeToken as string;
    const token = json(await t.anonymous('POST', '/auth/mfa', { challengeToken: challenge, code: await freshCode(secret, 'nomfa@example.org') })).accessToken as string;
    const ask = async (currentPassword: string, code: string) => as(token, 'POST', '/me/mfa/recovery-codes', { currentPassword, code });
    expect((await ask('not the password', '000000')).statusCode).toBe(400);
    const made = await ask(PASSWORD, await freshCode(secret, 'nomfa@example.org'));
    expect(made.statusCode, made.body).toBe(200);
    const fresh = json(made).recoveryCodes as string[];
    expect(fresh).toHaveLength(10);
    expect(fresh.some((c) => recovery.includes(c))).toBe(false);
    // The person stays signed in, and the old list is gone: a recovery code from it no longer signs anyone in.
    expect((await as(token, 'GET', '/me/mfa')).statusCode).toBe(200);
    const old = json(await signIn('nomfa@example.org')).challengeToken as string;
    expect((await t.anonymous('POST', '/auth/mfa/recovery', { challengeToken: old, recoveryCode: recovery[0] })).statusCode).toBe(401);
    expect((await t.anonymous('POST', '/auth/mfa/recovery', { challengeToken: old, recoveryCode: fresh[0] })).statusCode).toBe(200);
    (globalThis as any).__mfa = { secret, recovery: fresh.slice(1) };
  });

  it('refuses to move to required while an active account has no authenticator, and allows it when all have one', async () => {
    const lone = await accepted('nomfa-two@example.org');
    expect((await policy('required')).status).toBe(409);
    await t.db.pool.query(`UPDATE app_user SET status = 'disabled' WHERE id = $1`, [lone.id]);
    const first = await t.db.pool.query(`SELECT count(*)::int AS n FROM app_user u WHERE u.status = 'active' AND NOT EXISTS (SELECT 1 FROM mfa_factor f WHERE f.user_id = u.id AND f.confirmed_at IS NOT NULL)`);
    // Whatever else is active without one (the first account of this file), turn it off so only authenticator accounts remain.
    if (first.rows[0].n > 0) {
      await t.db.pool.query(`UPDATE app_user SET status = 'disabled' WHERE status = 'active' AND NOT EXISTS (SELECT 1 FROM mfa_factor f WHERE f.user_id = app_user.id AND f.confirmed_at IS NOT NULL)`);
    }
    expect((await policy('required')).status).toBe(200);
    // Under required nobody can turn theirs off, and an administrator resets by link, not by removing it.
    const { secret } = (globalThis as any).__mfa;
    const challenge = json(await signIn('nomfa@example.org')).challengeToken as string;
    const token = json(await t.anonymous('POST', '/auth/mfa', { challengeToken: challenge, code: await freshCode(secret, 'nomfa@example.org') })).accessToken as string;
    const me = json(await as(token, 'GET', '/me/mfa'));
    expect(me).toEqual({ enabled: true, policy: 'required', canTurnOff: false });
    expect((await as(token, 'POST', '/me/mfa/disable', { currentPassword: PASSWORD, code: (globalThis as any).__mfa.recovery[0] })).statusCode).toBe(409);
    const other = await t.db.pool.query(`SELECT id FROM app_user WHERE email = 'nomfa@example.org'`);
    expect((await t.call({ method: 'POST', url: `/accounts/${other.rows[0].id}/mfa/reset` })).status).toBe(409);
  });

  it('turns the authenticator off only with the password and a code, where people may choose', async () => {
    expect((await policy('optional')).status).toBe(200);
    const { secret, recovery } = (globalThis as any).__mfa as { secret: string; recovery: string[] };
    const challenge = json(await signIn('nomfa@example.org')).challengeToken as string;
    const token = json(await t.anonymous('POST', '/auth/mfa', { challengeToken: challenge, code: await freshCode(secret, 'nomfa@example.org') })).accessToken as string;
    expect(json(await as(token, 'GET', '/me/mfa')).canTurnOff).toBe(true);
    expect((await as(token, 'POST', '/me/mfa/disable', { currentPassword: 'not the password', code: recovery[0] })).statusCode).toBe(400);
    expect((await as(token, 'POST', '/me/mfa/disable', { currentPassword: PASSWORD, code: '000000' })).statusCode).toBe(400);
    const off = await as(token, 'POST', '/me/mfa/disable', { currentPassword: PASSWORD, code: recovery[0] });
    expect(off.statusCode, off.body).toBe(204);
    expect((await as(token, 'GET', '/me/mfa')).statusCode).toBe(401);
    expect(json(await signIn('nomfa@example.org')).status).toBe('signed_in');
  });

  it('lets an administrator remove another account\'s authenticator, but not their own', async () => {
    const made = await accepted('resetme@example.org', ['reporter']);
    const confirmed = await t.anonymous('POST', '/auth/invitations/confirm', { enrolmentToken: made.enrolmentToken, code: codeAt(made.secret, now()) });
    expect(confirmed.statusCode, confirmed.body).toBe(200);
    expect(((await t.call({ method: 'GET', url: '/accounts' })).body as any[]).find((a) => a.id === made.id).mfaConfirmed).toBe(true);
    const reset = await t.call({ method: 'POST', url: `/accounts/${made.id}/mfa/reset` });
    expect(reset.status, JSON.stringify(reset.body)).toBe(200);
    expect(reset.body.mfaConfirmed).toBe(false);
    expect(json(await signIn('resetme@example.org')).status).toBe('signed_in');
    const own = await t.db.pool.query(`SELECT id FROM app_user WHERE email = 'nomfa@example.org'`);
    expect((await t.call({ method: 'POST', url: `/accounts/${own.rows[0].id}/mfa/reset`, sub: own.rows[0].id })).status).toBe(400);
  });

  it('audits the policy change, the choice and the reset', async () => {
    const rows = await t.db.pool.query(`SELECT DISTINCT action FROM audit_event WHERE action LIKE 'auth.policy%' OR action LIKE 'account.mfa%' OR action LIKE 'account.recovery%' ORDER BY action`);
    const names = rows.rows.map((r) => r.action);
    for (const expected of ['auth.policy_changed', 'account.recovery_codes_regenerated', 'account.mfa_confirmed', 'account.mfa_disabled', 'account.mfa_reset', 'account.mfa_disable_failed']) {
      expect(names).toContain(expected);
    }
  });
});
