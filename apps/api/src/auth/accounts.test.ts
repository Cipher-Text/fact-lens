import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateKeyPair } from 'jose';
import { startTestApp } from '../test-harness';
import { codeAt, stepAt } from './totp';
import type { SignInOptions } from './sign-in.options';

const adminUrl = process.env.TEST_DATABASE_URL;
const ISSUER = 'https://api.test/';
const AUDIENCE = 'fact-lens-api';
const PASSWORD = 'a long and uncommon phrase';

describe.skipIf(!adminUrl)('account administration (database)', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;

  beforeAll(async () => {
    const keys = await generateKeyPair('ES256');
    const options: SignInOptions = {
      privateKey: keys.privateKey, publicKey: keys.publicKey, issuer: ISSUER, audience: AUDIENCE,
      encryptionKey: randomBytes(32), secureCookies: false, attemptsPerMinute: 100000, newsroomUrl: 'https://newsroom.test/',
    };
    t = await startTestApp(adminUrl!, { signIn: options });
  });
  afterAll(() => t?.close());

  const invite = (email: string, roleKeys: string[] = ['reporter'], roles = ['admin']) =>
    t.call({ method: 'POST', url: '/accounts/invitations', roles, body: { email, displayName: 'New Person', roleKeys } });
  const tokenFrom = (link: string) => link.split('#token=')[1]!;
  const accept = (token: string, password = PASSWORD) => t.anonymous('POST', '/auth/invitations/accept', { token, password });
  const confirm = (enrolmentToken: string, code: string) => t.anonymous('POST', '/auth/invitations/confirm', { enrolmentToken, code });
  const json = (res: { json: () => unknown }) => res.json() as any;
  const signIn = (email: string) => t.anonymous('POST', '/auth/sign-in', { email, password: PASSWORD });
  const list = async () => (await t.call({ method: 'GET', url: '/accounts' })).body as any[];

  /** Invites, accepts and confirms an account. Returns its id, secret and recovery codes. */
  async function onboarded(email: string, roleKeys: string[] = ['reporter']) {
    const made = await invite(email, roleKeys);
    expect(made.status).toBe(201);
    const acc = await accept(tokenFrom(made.body.link));
    expect(acc.statusCode, acc.body).toBe(200);
    const body = json(acc);
    const done = await confirm(body.enrolmentToken, codeAt(body.secret, stepAt(Math.floor(Date.now() / 1000))));
    expect(done.statusCode, done.body).toBe(200);
    return { id: made.body.userId as string, secret: body.secret as string, recoveryCodes: json(done).recoveryCodes as string[] };
  }

  it('lets an administrator invite a person, with a one-time link and roles', async () => {
    const res = await invite('invitee@example.org', ['reporter']);
    expect(res.status).toBe(201);
    expect(res.body.link).toMatch(/^https:\/\/newsroom\.test\/sign-in\/invitation#token=[A-Za-z0-9_-]{20,}$/);
    const found = (await list()).find((a) => a.email === 'invitee@example.org');
    expect(found).toEqual(expect.objectContaining({ status: 'invited', roleKeys: ['reporter'], mfaConfirmed: false }));
    expect(JSON.stringify(found)).not.toMatch(/password|secret|hash/i);
  });

  it('lists the roles that can be given, for administrators only', async () => {
    const res = await t.call({ method: 'GET', url: '/accounts/roles' });
    expect(res.status).toBe(200);
    expect(res.body).toEqual(expect.arrayContaining([expect.objectContaining({ key: 'admin' }), expect.objectContaining({ key: 'reporter' })]));
    expect((await t.call({ method: 'GET', url: '/accounts/roles', roles: ['reporter'] })).status).toBe(403);
  });

  it('refuses an invitation from someone without user.manage, and an unknown role', async () => {
    expect((await invite('denied@example.org', ['reporter'], ['reporter'])).status).toBe(403);
    expect((await invite('badrole@example.org', ['no_such_role'])).status).toBe(400);
    expect((await invite('invitee@example.org', ['reporter'])).status).toBe(409);
  });

  it('accepts an invitation with a password, refuses a common password, and never signs in before the setup is confirmed', async () => {
    const made = await invite('setup@example.org');
    const link = tokenFrom(made.body.link);
    expect((await accept(link, 'password12')).statusCode).toBe(400);
    const acc = await accept(link);
    expect(acc.statusCode).toBe(200);
    expect(json(acc).otpauthUrl).toMatch(/^otpauth:\/\/totp\//);
    expect((await signIn('setup@example.org')).statusCode).toBe(401);
  });

  it('confirms the authenticator app with a code, gives ten recovery codes once, and then allows sign-in', async () => {
    const made = await invite('confirm@example.org');
    const acc = json(await accept(tokenFrom(made.body.link)));
    expect((await confirm(acc.enrolmentToken, '000000')).statusCode).toBe(401);
    const done = await confirm(acc.enrolmentToken, codeAt(acc.secret, stepAt(Math.floor(Date.now() / 1000))));
    expect(done.statusCode).toBe(200);
    const codes = json(done).recoveryCodes as string[];
    expect(codes).toHaveLength(10);
    expect(codes.every((c) => /^[a-z2-9]{4}-[a-z2-9]{4}$/.test(c))).toBe(true);
    expect((await confirm(acc.enrolmentToken, codeAt(acc.secret, stepAt(Math.floor(Date.now() / 1000))))).statusCode).toBe(409);
    const challenge = json(await signIn('confirm@example.org'));
    expect(challenge.status).toBe('mfa_required');
    const code = await t.anonymous('POST', '/auth/mfa', { challengeToken: challenge.challengeToken, code: codeAt(acc.secret, stepAt(Math.floor(Date.now() / 1000)) + 1) });
    expect(code.statusCode).toBe(200);
  });

  it('refuses an invitation that was already used and one that has expired', async () => {
    const made = await invite('once@example.org');
    const link = tokenFrom(made.body.link);
    expect((await accept(link)).statusCode).toBe(200);
    expect((await accept(link)).statusCode).toBe(400);
    const late = await invite('late@example.org');
    await t.db.pool.query(`UPDATE auth_invitation SET expires_at = now() - interval '1 minute' WHERE user_id = $1`, [late.body.userId]);
    expect((await accept(tokenFrom(late.body.link))).statusCode).toBe(400);
  });

  it('ends an account\'s sign-ins when an administrator reissues its link, and the account must set up again', async () => {
    const acc = await onboarded('reissue@example.org');
    const first = await t.anonymous('POST', '/auth/sign-in', { email: 'reissue@example.org', password: PASSWORD });
    const challenge = json(first);
    const signedIn = await t.anonymous('POST', '/auth/mfa', { challengeToken: challenge.challengeToken, code: codeAt(acc.secret, stepAt(Math.floor(Date.now() / 1000)) + 1) });
    expect(signedIn.statusCode).toBe(200);
    const cookie = String((signedIn.headers['set-cookie'] as string).split(';')[0]);
    const reissued = await t.call({ method: 'POST', url: `/accounts/${acc.id}/invitation`, roles: ['admin'] });
    expect(reissued.status).toBe(201);
    expect((await t.app.inject({ method: 'POST', url: '/auth/refresh', headers: { cookie } })).statusCode).toBe(401);
    const again = json(await accept(tokenFrom(reissued.body.link), 'another uncommon phrase'));
    expect(again.secret).toBeDefined();
    expect((await t.anonymous('POST', '/auth/sign-in', { email: 'reissue@example.org', password: 'another uncommon phrase' })).statusCode).toBe(401);
  });

  it('replaces an account\'s roles, and refuses an unknown one', async () => {
    const acc = await onboarded('roles@example.org', ['reporter']);
    const changed = await t.call({ method: 'PUT', url: `/accounts/${acc.id}/roles`, roles: ['admin'], body: { roleKeys: ['copy_editor'] } });
    expect(changed.status).toBe(200);
    expect(changed.body.roleKeys).toEqual(['copy_editor']);
    expect((await t.call({ method: 'PUT', url: `/accounts/${acc.id}/roles`, roles: ['admin'], body: { roleKeys: ['bogus'] } })).status).toBe(400);
  });

  it('turns an account off, which ends its sign-ins and stops it signing in, and turns it on again', async () => {
    const acc = await onboarded('onoff@example.org');
    const off = await t.call({ method: 'PUT', url: `/accounts/${acc.id}/status`, roles: ['admin'], body: { status: 'disabled' } });
    expect(off.body.status).toBe('disabled');
    expect((await signIn('onoff@example.org')).statusCode).toBe(401);
    const on = await t.call({ method: 'PUT', url: `/accounts/${acc.id}/status`, roles: ['admin'], body: { status: 'active' } });
    expect(on.body.status).toBe('active');
    expect((await signIn('onoff@example.org')).statusCode).toBe(200);
  });

  it('refuses an access token that was issued before the account was turned off', async () => {
    const acc = await onboarded('live-off@example.org');
    const challenge = json(await t.anonymous('POST', '/auth/sign-in', { email: 'live-off@example.org', password: PASSWORD }) as any);
    const signedIn = await t.anonymous('POST', '/auth/mfa', { challengeToken: challenge.challengeToken, code: codeAt(acc.secret, stepAt(Math.floor(Date.now() / 1000)) + 1) });
    const token = json(signedIn).accessToken as string;
    const before = await t.app.inject({ method: 'GET', url: '/news', headers: { authorization: 'Bearer ' + token } });
    expect(before.statusCode).toBe(200);
    await t.call({ method: 'PUT', url: `/accounts/${acc.id}/status`, roles: ['admin'], body: { status: 'disabled' } });
    const after = await t.app.inject({ method: 'GET', url: '/news', headers: { authorization: 'Bearer ' + token } });
    expect(after.statusCode).toBe(401);
  });

  it('lets an administrator set another account\'s password, which ends its sign-ins; the old password stops working', async () => {
    const acc = await onboarded('pwset@example.org');
    const NEW = 'another long uncommon phrase';
    expect((await t.call({ method: 'PUT', url: `/accounts/${acc.id}/password`, roles: ['reporter'], body: { newPassword: NEW } })).status).toBe(403);
    expect((await t.call({ method: 'PUT', url: `/accounts/${acc.id}/password`, roles: ['admin'], body: { newPassword: 'short' } })).status).toBe(400);
    const res = await t.call({ method: 'PUT', url: `/accounts/${acc.id}/password`, roles: ['admin'], body: { newPassword: NEW } });
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).not.toMatch(/password|hash/i);
    expect((await signIn('pwset@example.org')).statusCode).toBe(401);
    expect((await t.anonymous('POST', '/auth/sign-in', { email: 'pwset@example.org', password: NEW })).statusCode).toBe(200);
  });

  it('does not let a disabled account turn itself back on with a link issued before it was disabled', async () => {
    const made = await invite('disabled-link@example.org');
    await t.call({ method: 'PUT', url: `/accounts/${made.body.userId}/status`, roles: ['admin'], body: { status: 'disabled' } });
    const res = await accept(tokenFrom(made.body.link));
    expect(res.statusCode).toBe(400);
    expect((await list()).find((a) => a.id === made.body.userId)?.status).toBe('disabled');
  });

  it('moves a disabled account that never finished setting up back to invited, where a new link works', async () => {
    const made = await invite('reopened@example.org');
    const id = made.body.userId as string;
    const status = (value: 'active' | 'disabled') => t.call({ method: 'PUT', url: `/accounts/${id}/status`, roles: ['admin'], body: { status: value } });
    await status('disabled');
    const on = await status('active');
    expect(on.status).toBe(200);
    expect(on.body.status).toBe('invited');
    // The link from before it was turned off stays dead; only a new one works.
    expect((await accept(tokenFrom(made.body.link))).statusCode).toBe(400);
    const again = await t.call({ method: 'POST', url: `/accounts/${id}/invitation`, roles: ['admin'] });
    expect((await accept(tokenFrom(again.body.link))).statusCode).toBe(200);
  });

  it('keeps at least one active administrator, and stops an administrator removing or turning off their own account', async () => {
    const put = (id: string, what: 'roles' | 'status', body: unknown, sub?: string) =>
      t.call({ method: 'PUT', url: `/accounts/${id}/${what}`, roles: ['admin'], body, ...(sub ? { sub } : {}) });
    const first = await onboarded('admin-one@example.org', ['admin']);
    const others = (await list()).filter((a) => a.id !== first.id && a.status === 'active' && a.roleKeys.includes('admin'));
    // Only the account that is the last active administrator is protected, so make it the only one.
    for (const o of others) await t.db.pool.query(`DELETE FROM user_role WHERE user_id = $1 AND role_key = 'admin'`, [o.id]);
    const lastRole = await put(first.id, 'roles', { roleKeys: ['reporter'] });
    expect(lastRole.status).toBe(409);
    expect((await put(first.id, 'status', { status: 'disabled' })).status).toBe(409);
    const second = await onboarded('admin-two@example.org', ['admin']);
    expect((await put(first.id, 'roles', { roleKeys: ['admin', 'reporter'] })).status).toBe(200);
    expect((await put(first.id, 'roles', { roleKeys: ['reporter'] }, first.id)).status).toBe(400);
    expect((await put(first.id, 'status', { status: 'disabled' }, first.id)).status).toBe(400);
    expect((await put(first.id, 'status', { status: 'disabled' })).status).toBe(200);
    expect((await put(second.id, 'status', { status: 'disabled' })).status).toBe(409);
  });

  it('lets a person change their own password with the current one, and ends their sign-ins', async () => {
    const acc = await onboarded('own-pw@example.org');
    const NEW = 'a different long uncommon phrase';
    const change = (body: unknown) => t.call({ method: 'PUT', url: '/me/password', roles: ['reporter'], sub: acc.id, body });
    expect((await change({ currentPassword: 'not the password at all', newPassword: NEW })).status).toBe(400);
    expect((await change({ currentPassword: PASSWORD, newPassword: PASSWORD })).status).toBe(400);
    expect((await change({ currentPassword: PASSWORD, newPassword: 'short' })).status).toBe(400);
    expect((await change({ currentPassword: PASSWORD, newPassword: NEW })).status).toBe(204);
    expect((await signIn('own-pw@example.org')).statusCode).toBe(401);
    expect((await t.anonymous('POST', '/auth/sign-in', { email: 'own-pw@example.org', password: NEW })).statusCode).toBe(200);
  });

  it('takes no code guesses from a locked account, even with a challenge that was issued before the lock', async () => {
    const acc = await onboarded('locked-code@example.org');
    const challenge = json(await t.anonymous('POST', '/auth/sign-in', { email: 'locked-code@example.org', password: PASSWORD })).challengeToken as string;
    for (let i = 0; i < 5; i += 1) expect((await t.anonymous('POST', '/auth/mfa', { challengeToken: challenge, code: '000000' })).statusCode).toBe(401);
    const row = await t.db.pool.query('SELECT locked_until FROM app_user WHERE id = $1', [acc.id]);
    expect(row.rows[0].locked_until).not.toBeNull();
    const right = codeAt(acc.secret, stepAt(Math.floor(Date.now() / 1000)) + 1);
    expect((await t.anonymous('POST', '/auth/mfa', { challengeToken: challenge, code: right })).statusCode).toBe(401);
    expect((await t.anonymous('POST', '/auth/mfa/recovery', { challengeToken: challenge, recoveryCode: acc.recoveryCodes[0] })).statusCode).toBe(401);
  });

  it('counts wrong current passwords in "change my password" towards the lockout', async () => {
    const acc = await onboarded('locked-own@example.org');
    const change = (currentPassword: string) => t.call({
      method: 'PUT', url: '/me/password', roles: ['reporter'], sub: acc.id, body: { currentPassword, newPassword: 'yet another long uncommon phrase' },
    });
    for (let i = 0; i < 4; i += 1) expect((await change('wrong password number ' + i)).status).toBe(400);
    expect((await change('wrong password number 5')).status).toBe(429);
    expect((await change(PASSWORD)).status).toBe(429);
    expect((await signIn('locked-own@example.org')).statusCode).toBe(401);
  });

  it('ends an access token when its sign-in is revoked, not only when it expires', async () => {
    const acc = await onboarded('revoked-token@example.org');
    const challenge = json(await t.anonymous('POST', '/auth/sign-in', { email: 'revoked-token@example.org', password: PASSWORD })).challengeToken as string;
    const signedIn = await t.anonymous('POST', '/auth/mfa', { challengeToken: challenge, code: codeAt(acc.secret, stepAt(Math.floor(Date.now() / 1000)) + 1) });
    const token = json(signedIn).accessToken as string;
    const get = () => t.app.inject({ method: 'GET', url: '/news', headers: { authorization: 'Bearer ' + token } });
    expect((await get()).statusCode).toBe(200);
    await t.call({ method: 'PUT', url: `/accounts/${acc.id}/password`, roles: ['admin'], body: { newPassword: 'a changed long uncommon phrase' } });
    expect((await get()).statusCode).toBe(401);
  });

  it('refuses to turn on an account that has not finished setting up', async () => {
    const made = await invite('unfinished@example.org');
    const res = await t.call({ method: 'PUT', url: `/accounts/${made.body.userId}/status`, roles: ['admin'], body: { status: 'active' } });
    expect(res.status).toBe(409);
  });

  it('writes an audit event for each change', async () => {
    const actions = await t.db.pool.query(
      `SELECT DISTINCT action FROM audit_event WHERE action LIKE 'account.%' OR action LIKE 'auth.%' ORDER BY action`);
    const names = actions.rows.map((r) => r.action);
    for (const expected of ['account.invite', 'account.invitation_accepted', 'account.mfa_confirmed', 'account.roles', 'account.password_set', 'account.password_changed', 'account.password_change_failed', 'account.disabled', 'account.enabled']) {
      expect(names).toContain(expected);
    }
  });
});
