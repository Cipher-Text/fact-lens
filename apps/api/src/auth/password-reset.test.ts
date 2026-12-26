import { randomBytes } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { generateKeyPair } from 'jose';
import type { Pool } from 'pg';
import { PG_POOL } from '../db/pool';
import type { Mail } from '../mail/mailer';
import { startTestApp } from '../test-harness';
import { PasswordResetService } from './password-reset.service';
import type { SignInOptions } from './sign-in.options';

const adminUrl = process.env.TEST_DATABASE_URL;
const PASSWORD = 'a long and uncommon phrase';
const NEW = 'another long uncommon phrase';

describe.skipIf(!adminUrl)('password reset by email (database)', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  const outbox: Mail[] = [];

  beforeAll(async () => {
    const keys = await generateKeyPair('ES256');
    const options: SignInOptions = {
      privateKey: keys.privateKey, publicKey: keys.publicKey, issuer: 'https://api.test/', audience: 'fact-lens-api',
      encryptionKey: randomBytes(32), secureCookies: false, attemptsPerMinute: 100000, newsroomUrl: 'https://newsroom.test/',
    };
    t = await startTestApp(adminUrl!, { signIn: options, mailer: { send: async (mail) => { outbox.push(mail); } } });
  });
  afterAll(() => t?.close());

  const settled = () => t.app.get(PasswordResetService).settled();
  const ask = async (email: string) => {
    const res = await t.anonymous('POST', '/auth/password-reset', { email });
    await settled();
    return res;
  };
  const use = (token: string, password = NEW) => t.anonymous('POST', '/auth/password-reset/confirm', { token, password });
  const signIn = (email: string, password: string) => t.anonymous('POST', '/auth/sign-in', { email, password });
  const tokenIn = (mail: Mail) => /#token=([A-Za-z0-9_-]+)/.exec(mail.text)![1]!;
  const admin = (method: 'PUT' | 'POST', url: string, body?: unknown) => t.call({ method, url, roles: ['admin'], body });

  /** An active account with a password and no authenticator (the policy lets people choose). */
  async function account(email: string) {
    const made = await admin('POST', '/accounts/invitations', { email, displayName: 'New Person', roleKeys: ['reporter'] });
    expect(made.status).toBe(201);
    expect(made.body.emailed).toBe(true);
    const link = outbox.at(-1)!;
    expect(link.to).toBe(email);
    expect(link.text).toContain(made.body.link);
    await admin('PUT', '/accounts/policy', { policy: 'optional' });
    const accepted = await t.anonymous('POST', '/auth/invitations/accept', { token: made.body.link.split('#token=')[1], password: PASSWORD });
    expect(accepted.statusCode, accepted.body).toBe(200);
    // Under the optional policy the account is active at once; under required it was made before the switch.
    await t.app.get<Pool>(PG_POOL).query(`UPDATE app_user SET status = 'active' WHERE id = $1`, [made.body.userId]);
    return made.body.userId as string;
  }

  it('emails a link that sets a new password once', async () => {
    await account('reset@example.org');
    outbox.length = 0;
    expect((await ask('RESET@example.org')).statusCode).toBe(202);
    expect(outbox).toHaveLength(1);
    expect(outbox[0]!.text).toContain('https://newsroom.test/sign-in/reset#token=');
    const token = tokenIn(outbox[0]!);
    expect((await use(token, 'password12')).statusCode).toBe(400);
    expect((await use(token)).statusCode).toBe(204);
    expect((await signIn('reset@example.org', PASSWORD)).statusCode).toBe(401);
    expect((await signIn('reset@example.org', NEW)).statusCode).toBe(200);
    expect((await use(token, 'yet another uncommon phrase')).statusCode).toBe(400);
  });

  it('answers the same for an unknown address and sends nothing, and does not send twice in a row', async () => {
    await account('twice@example.org');
    outbox.length = 0;
    const unknown = await ask('nobody@example.org');
    const known = await ask('twice@example.org');
    await ask('twice@example.org');
    expect([unknown.statusCode, unknown.body]).toEqual([known.statusCode, known.body]);
    expect(outbox.map((m) => m.to)).toEqual(['twice@example.org']);
  });

  it('refuses a link after the password changed another way, or the account was turned off', async () => {
    const changed = await account('changed@example.org');
    const off = await account('off@example.org');
    outbox.length = 0;
    await ask('changed@example.org');
    await ask('off@example.org');
    await admin('PUT', `/accounts/${changed}/password`, { newPassword: 'set by an administrator today' });
    await admin('PUT', `/accounts/${off}/status`, { status: 'disabled' });
    await admin('PUT', `/accounts/${off}/status`, { status: 'active' });
    for (const mail of outbox) expect((await use(tokenIn(mail))).statusCode).toBe(400);
  });
});
