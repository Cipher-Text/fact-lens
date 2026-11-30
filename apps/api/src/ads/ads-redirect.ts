import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * A click link (ADR-070): `base64url(JSON {adId, exp})` + "." + `base64url(HMAC-SHA256)`. The token carries only the ad
 * and its expiry. The target address is read from the database at the click, never from the token.
 */
export function signClick(adId: string, expiresAtMs: number, secret: string): string {
  const payload = Buffer.from(JSON.stringify({ adId, exp: expiresAtMs })).toString('base64url');
  return `${payload}.${mac(payload, secret)}`;
}

/** The ad id if the token is genuine and not expired, otherwise null. Never throws on a malformed token. */
export function verifyClick(token: string, secret: string, nowMs: number): string | null {
  const dot = token.indexOf('.');
  if (dot <= 0 || dot === token.length - 1) return null;
  const payload = token.slice(0, dot);
  const given = Buffer.from(token.slice(dot + 1));
  const expected = Buffer.from(mac(payload, secret));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { adId?: unknown; exp?: unknown };
    if (typeof parsed.adId !== 'string' || typeof parsed.exp !== 'number') return null;
    return parsed.exp > nowMs ? parsed.adId : null;
  } catch {
    return null;
  }
}

function mac(payload: string, secret: string): string {
  return createHmac('sha256', secret).update(`ad-click-v1|${payload}`).digest('base64url');
}
