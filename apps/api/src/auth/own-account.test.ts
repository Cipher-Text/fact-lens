import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateKeyPair } from 'jose';
import { startTestApp } from '../test-harness';
import type { SignInOptions } from './sign-in.options';

const adminUrl = process.env.TEST_DATABASE_URL;
const PASSWORD = 'a long and uncommon phrase';

/** A person's own account: profile, name, sign-ins and activity. Everything acts on the caller only. */
describe.skipIf(!adminUrl)('own account (database)', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;

  beforeAll(async () => {
    const keys = await generateKeyPair('ES256');
    const options: SignInOptions = {
      privateKey: keys.privateKey, publicKey: keys.publicKey, issuer: 'https://api.test/', audience: 'fact-lens-api',
      encryptionKey: randomBytes(32), secureCookies: false, attemptsPerMinute: 100000, newsroomUrl: 'https://newsroom.test/',
    };
    t = await startTestApp(adminUrl!, { signIn: options });
    // Password-only sign-in keeps the test short; the routes under test need no second factor.
    expect((await t.call({ method: 'PUT', url: '/accounts/policy', body: { policy: 'optional' } })).status).toBe(200);
  });
  afterAll(() => t?.close());

  const json = (res: { json: () => unknown }) => res.json() as any;
  const as = (token: string, method: 'GET' | 'POST' | 'PUT' | 'DELETE', url: string, payload?: unknown) =>
    t.app.inject({ method, url, payload: payload as object | undefined, headers: { authorization: `Bearer ${token}` } });

  async function person(email: string, displayName = 'Person') {
    const made = await t.call({ method: 'POST', url: '/accounts/invitations', body: { email, displayName, roleKeys: ['reporter'] } });
    expect(made.status).toBe(201);
    const res = await t.anonymous('POST', '/auth/invitations/accept', { token: String(made.body.link).split('#token=')[1], password: PASSWORD });
    expect(res.statusCode, res.body).toBe(200);
    return { id: made.body.userId as string, email };
  }
  /** A sign-in from a browser, as the newsroom forwards it. */
  async function signIn(email: string, device?: string) {
    const res = await t.app.inject({
      method: 'POST', url: '/auth/sign-in', payload: { email, password: PASSWORD },
      headers: device === undefined ? {} : { 'x-newsroom-user-agent': device },
    });
    expect(res.statusCode, res.body).toBe(200);
    return json(res).accessToken as string;
  }

  it('shows the profile, and lets a person change only their display name', async () => {
    const me = await person('profile@example.org', 'Rima');
    const token = await signIn(me.email);
    const profile = json(await as(token, 'GET', '/me/profile'));
    expect(profile).toMatchObject({ displayName: 'Rima', email: 'profile@example.org', roles: ['reporter'] });
    expect(profile.capabilities).toContain('news.edit');
    expect(profile.lastSignInAt).toEqual(expect.any(String));

    const changed = await as(token, 'PUT', '/me/profile', { displayName: '  Rima Akter  ' });
    expect(json(changed)).toEqual({ displayName: 'Rima Akter' });
    expect(json(await as(token, 'GET', '/me/profile')).displayName).toBe('Rima Akter');
    // A name change does not end sign-ins: nothing about who may sign in changed.
    expect((await as(token, 'GET', '/me/profile')).statusCode).toBe(200);
    expect((await t.db.pool.query(`SELECT previous_state, new_state FROM audit_event WHERE action = 'account.profile_changed' AND object_id = $1`, [me.id])).rows)
      .toEqual([{ previous_state: 'Rima', new_state: 'Rima Akter' }]);

    for (const bad of [{ displayName: '   ' }, { displayName: 'x'.repeat(201) }, { displayName: 'Ok', email: 'other@example.org' }, {}]) {
      expect((await as(token, 'PUT', '/me/profile', bad)).statusCode).toBe(400);
    }
    expect((await t.anonymous('GET', '/me/profile')).statusCode).toBe(401);
  });

  it('lists a person\'s own sign-ins with their devices, and ends another one', async () => {
    const me = await person('sessions@example.org');
    const first = await signIn(me.email, 'Mozilla/5.0 (Macintosh) Chrome/130');
    const second = await signIn(me.email, `Mozilla/5.0 (Windows)\u0007\n${'x'.repeat(300)}`);
    const list = json(await as(first, 'GET', '/me/sessions')) as any[];
    expect(list).toHaveLength(2);
    const mine = list.find((s) => s.current);
    expect(mine).toMatchObject({ device: 'Mozilla/5.0 (Macintosh) Chrome/130', secondFactor: false });
    const other = list.find((s) => !s.current)!;
    expect(other.device).toHaveLength(200);                     // cut to the column's limit
    expect(other.device).not.toMatch(/[\u0000-\u001f]/);        // control characters dropped

    expect((await as(first, 'DELETE', `/me/sessions/${mine.id}`)).statusCode).toBe(409);   // the one in use
    expect((await as(first, 'DELETE', `/me/sessions/${other.id}`)).statusCode).toBe(204);
    expect((await as(second, 'GET', '/me/profile')).statusCode).toBe(401);                   // its token stops at once
    expect((await as(first, 'GET', '/me/profile')).statusCode).toBe(200);
    expect((await as(first, 'DELETE', `/me/sessions/${other.id}`)).statusCode).toBe(404);   // already over
    expect((await as(first, 'DELETE', '/me/sessions/not-an-id')).statusCode).toBe(400);
  });

  it('never lets one person see or end another person\'s sign-ins', async () => {
    const a = await person('iso-a@example.org');
    const b = await person('iso-b@example.org');
    const tokenA = await signIn(a.email);
    const tokenB = await signIn(b.email);
    const bSession = (json(await as(tokenB, 'GET', '/me/sessions')) as any[])[0].id;
    expect((json(await as(tokenA, 'GET', '/me/sessions')) as any[]).map((s) => s.id)).not.toContain(bSession);
    expect((await as(tokenA, 'DELETE', `/me/sessions/${bSession}`)).statusCode).toBe(404);
    expect((await as(tokenB, 'GET', '/me/profile')).statusCode).toBe(200);
  });

  it('ends every other sign-in and keeps this one', async () => {
    const me = await person('others@example.org');
    const keep = await signIn(me.email);
    const gone1 = await signIn(me.email);
    const gone2 = await signIn(me.email);
    expect(json(await as(keep, 'POST', '/me/sessions/revoke-others'))).toEqual({ revoked: 2 });
    expect((await as(gone1, 'GET', '/me/profile')).statusCode).toBe(401);
    expect((await as(gone2, 'GET', '/me/profile')).statusCode).toBe(401);
    expect((await as(keep, 'GET', '/me/profile')).statusCode).toBe(200);
    expect(json(await as(keep, 'POST', '/me/sessions/revoke-others'))).toEqual({ revoked: 0 });
  });

  it('lists recent activity on the account without addresses', async () => {
    const me = await person('activity@example.org');
    const token = await signIn(me.email);
    await t.anonymous('POST', '/auth/sign-in', { email: me.email, password: 'a wrong phrase entirely' });
    await as(token, 'PUT', '/me/profile', { displayName: 'New Name' });
    const list = json(await as(token, 'GET', '/me/activity')) as any[];
    const actions = list.map((e) => e.action);
    expect(actions).toEqual(expect.arrayContaining(['auth.sign_in', 'auth.sign_in_failed', 'account.profile_changed']));
    expect(list.find((e) => e.action === 'auth.sign_in')).toMatchObject({ bySelf: true, detail: 'password only' });
    expect(list.find((e) => e.action === 'auth.sign_in_failed')).toMatchObject({ bySelf: false });
    expect(JSON.stringify(list)).not.toMatch(/ip|hash/i);
    expect(list[0].at >= list[list.length - 1].at).toBe(true);   // newest first
  });

  it('has nothing to show for an identity this backend does not manage', async () => {
    for (const url of ['/me/profile', '/me/sessions', '/me/activity']) {
      expect((await t.call({ method: 'GET', url, roles: ['reporter'] })).status).toBe(404);
    }
  });
});
