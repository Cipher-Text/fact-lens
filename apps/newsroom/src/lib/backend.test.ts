import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/env', () => ({ getEnv: () => ({ API_BASE_URL: 'http://api.test' }), isSecure: () => false }));

import { acceptInvitation, passwordStep } from './backend';

/** A fake API answer: a JSON body, and optionally the API's refresh cookie. */
const answer = (body: unknown, cookie?: string) => {
  const headers = new Headers({ 'content-type': 'application/json' });
  if (cookie) headers.append('set-cookie', cookie);
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status: 200, headers })));
};

// A JWT with sub "u1": only the payload is read, never verified here (the API signs it).
const jwt = `x.${Buffer.from(JSON.stringify({ sub: 'u1' })).toString('base64url')}.y`;

describe('the password step', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('moves on to the code when the API asks for one', async () => {
    answer({ status: 'mfa_required', challengeToken: 'c', expiresAt: '2030-01-01T00:00:00Z' });
    expect(await passwordStep('a@b.org', 'pw', null)).toEqual({ challengeToken: 'c' });
  });

  it('starts a session when the API signs the person in by password alone (the authenticator is optional)', async () => {
    answer(
      { status: 'signed_in', accessToken: jwt, accessExpiresAt: '2030-01-01T00:15:00Z', sessionExpiresAt: '2030-01-01T08:00:00Z' },
      'fl_refresh=rt123; Path=/auth; HttpOnly',
    );
    const result = await passwordStep('a@b.org', 'pw', null);
    expect('session' in result && result.session.sub).toBe('u1');
    expect('session' in result && result.session.refreshToken).toBe('rt123');
  });

  it('refuses an answer it does not know', async () => {
    answer({ status: 'something_else' });
    await expect(passwordStep('a@b.org', 'pw', null)).rejects.toThrow(/unexpected answer/);
  });
});

describe('accepting an invitation', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('says whether the authenticator setup can be skipped', async () => {
    answer({ secret: 'S'.repeat(16), otpauthUrl: 'otpauth://totp/x', enrolmentToken: 't', mfaOptional: true });
    expect((await acceptInvitation('tok', 'a long and uncommon phrase', null)).mfaOptional).toBe(true);
    answer({ secret: 'S'.repeat(16), otpauthUrl: 'otpauth://totp/x', enrolmentToken: 't', mfaOptional: false });
    expect((await acceptInvitation('tok', 'a long and uncommon phrase', null)).mfaOptional).toBe(false);
  });
});
