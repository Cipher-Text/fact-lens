import { randomBytes } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { generateKeyPair } from 'jose';
import { startTestApp } from '../test-harness';

const adminUrl = process.env.TEST_DATABASE_URL;
const ISSUER = 'https://idp.test/';
const AUDIENCE = 'fact-lens-api';

describe.skipIf(!adminUrl || !process.env.TEST_REDIS_URL)('sign-in limit from rate_limit.login (R4)', () => {
  const attempt = (t: Awaited<ReturnType<typeof startTestApp>>) =>
    t.app.inject({ method: 'POST', url: '/auth/sign-in', payload: { email: 'x@example.org', password: 'not-the-password-123' } });

  const setLimit = (t: Awaited<ReturnType<typeof startTestApp>>, value: string) =>
    t.db.pool.query(`UPDATE configuration SET value = $1::jsonb WHERE key = 'rate_limit.login' AND scope = 'global'`, [value]);

  it('counts sign-in attempts against the row and refuses the one past it', async () => {
    const keys = await generateKeyPair('ES256');
    const t = await startTestApp(adminUrl!, {
      signIn: {
        privateKey: keys.privateKey, publicKey: keys.publicKey, issuer: ISSUER, audience: AUDIENCE,
        encryptionKey: randomBytes(32), secureCookies: false, newsroomUrl: 'https://newsroom.test',
      },
    });
    try {
      await setLimit(t, '{"limit":2,"windowSeconds":60}');
      const statuses: number[] = [];
      for (let i = 0; i < 3; i += 1) statuses.push((await attempt(t)).statusCode);
      expect(statuses).toEqual([401, 401, 429]);
    } finally {
      await t.close();
    }
  });

  it('a row that breaks the floor falls back to 20 a minute, so it cannot loosen sign-in', async () => {
    const keys = await generateKeyPair('ES256');
    const t = await startTestApp(adminUrl!, {
      signIn: {
        privateKey: keys.privateKey, publicKey: keys.publicKey, issuer: ISSUER, audience: AUDIENCE,
        encryptionKey: randomBytes(32), secureCookies: false, newsroomUrl: 'https://newsroom.test',
      },
    });
    try {
      await setLimit(t, '{"limit":100,"windowSeconds":60}');
      const statuses: number[] = [];
      for (let i = 0; i < 21; i += 1) statuses.push((await attempt(t)).statusCode);
      expect(statuses.slice(0, 20).every((s) => s === 401)).toBe(true);
      expect(statuses[20]).toBe(429);
    } finally {
      await t.close();
    }
  });
});
