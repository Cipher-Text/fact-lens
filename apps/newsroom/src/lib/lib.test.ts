import { describe, expect, it } from 'vitest';
import { principalSchema } from '@fact-lens/contracts';
import { isTrustedRequest } from './csrf';
import { dateFromExpiry, expiryFromDate, formatBytes, mediaFileUrl, rightsStatus } from './media';
import { accountIds, formatDateTime, formatLabel, makeNamer, pickTitle, relativeTime, statusTone } from './format';
import { groupedNav, visibleNav } from './nav';
import { leavesPage } from './unsaved';
import { describeLimit, flagTitle, formatWindow, limitLabel } from './config';
import { describeAccess, describeActivity, deviceLabel, isWarning } from './account';
import { apiUrl, isAllowedApiRequest } from './proxy-allow';
import { cookieNames, MAX_COOKIE_VALUE, openSession, openSignInFlow, readSession, safeReturnTo, sealSession, sealSignInFlow, type Session } from './session';

const secret = 'a'.repeat(32);
const session: Session = {
  sub: 'u1', accessToken: 'tok', refreshToken: 'refresh-token', expiresAt: Math.floor(Date.now() / 1000) + 600,
  sessionExpiresAt: Math.floor(Date.now() / 1000) + 8 * 3600,
};

describe('session cookies', () => {
  it('round-trips and rejects tampering, the wrong secret, and expiry', async () => {
    const sealed = await sealSession(session, secret);
    expect(await openSession(sealed, secret)).toEqual(session);
    expect(await openSession(sealed.slice(0, -2) + 'xx', secret)).toBeNull();
    expect(await openSession(sealed, 'b'.repeat(32))).toBeNull();
    expect(await openSession(undefined, secret)).toBeNull();
    expect(await openSession('garbage', secret)).toBeNull();
    const old = await sealSession({ ...session, sessionExpiresAt: Math.floor(Date.now() / 1000) + 30 }, secret);
    expect(await openSession(old, secret, Date.now() + 60_000)).toBeNull();
  });

  it('does not let a login-flow cookie pass as a session, or the reverse', async () => {
    const flow = await sealSignInFlow({ returnTo: '/', challengeToken: 'c' }, secret);
    expect(await openSession(flow, secret)).toBeNull();
    expect(await openSignInFlow(await sealSession(session, secret), secret)).toBeNull();
    expect(await openSignInFlow(flow, secret)).toMatchObject({ challengeToken: 'c', returnTo: '/' });
    expect(await readSession(flow, secret)).toBeNull();
  });

  it('encrypts: the token is not readable in the cookie', async () => {
    const sealed = await sealSession({ ...session, accessToken: 'super-secret-access-token' }, secret);
    expect(sealed).not.toContain('super-secret');
    expect(Buffer.from(sealed.split('.')[3] ?? '', 'base64url').toString()).not.toContain('super-secret');
    expect(sealed.length).toBeLessThan(MAX_COOKIE_VALUE);
  });

  it('uses host-locked cookie names only over https', () => {
    expect(cookieNames(true).session.startsWith('__Host-')).toBe(true);
    expect(cookieNames(false).session).toBe('nr_session');
  });
});

describe('safeReturnTo', () => {
  it('keeps in-app paths and drops everything else', () => {
    expect(safeReturnTo('/news/abc?x=1')).toBe('/news/abc?x=1');
    for (const bad of ['//evil.com', 'https://evil.com', '/\\evil.com', 'javascript:alert(1)', '', null, undefined, '/auth/login', '/api/me', '/a\nb']) {
      expect(safeReturnTo(bad)).toBe('/');
    }
  });
});

describe('origin check', () => {
  const base = 'https://news.example.com';
  it('lets reads through and requires a matching Origin for writes', () => {
    expect(isTrustedRequest('GET', null, base)).toBe(true);
    expect(isTrustedRequest('POST', 'https://news.example.com', base)).toBe(true);
    expect(isTrustedRequest('POST', null, base)).toBe(false);
    expect(isTrustedRequest('PUT', 'https://evil.example.com', base)).toBe(false);
    expect(isTrustedRequest('DELETE', 'http://news.example.com', base)).toBe(false);
    expect(isTrustedRequest('POST', 'null', base)).toBe(false);
  });
});

describe('API proxy allowlist', () => {
  it('allows the newsroom surface and nothing else', () => {
    expect(isAllowedApiRequest('GET', ['news'])).toBe(true);
    expect(isAllowedApiRequest('POST', ['news', 'abc', 'transitions'])).toBe(true);
    expect(isAllowedApiRequest('DELETE', ['news', 'a', 'sources', 'b'])).toBe(true);
    expect(isAllowedApiRequest('GET', ['config', 'flags'])).toBe(true);
    expect(isAllowedApiRequest('PUT', ['config', 'flags', 'ads.serving'])).toBe(true);
    expect(isAllowedApiRequest('POST', ['config', 'locales'])).toBe(true);
    expect(isAllowedApiRequest('PUT', ['config', 'locales', 'hi'])).toBe(true);
    expect(isAllowedApiRequest('PUT', ['taxonomy', 'categories', 'order'])).toBe(true);
    expect(isAllowedApiRequest('GET', ['taxonomy', 'tags'])).toBe(true);
    expect(isAllowedApiRequest('GET', ['public', 'navigation', 'en'])).toBe(false);
  });
  it('lets the advertising editor through, but not the reader\'s click link', () => {
    expect(isAllowedApiRequest('GET', ['ads', 'advertisers'])).toBe(true);
    expect(isAllowedApiRequest('POST', ['ads', 'advertisers'])).toBe(true);
    expect(isAllowedApiRequest('PUT', ['ads', 'campaigns', 'abc'])).toBe(true);
    expect(isAllowedApiRequest('PUT', ['ads', 'placements', 'abc'])).toBe(true);
    expect(isAllowedApiRequest('POST', ['ads', 'ads'])).toBe(true);
    expect(isAllowedApiRequest('PUT', ['ads', 'ads', 'abc'])).toBe(true);
    expect(isAllowedApiRequest('GET', ['ads', 'go'])).toBe(false);
    expect(isAllowedApiRequest('GET', ['ads'])).toBe(false);
  });
  it('lets the media library through, but not its internals', () => {
    expect(isAllowedApiRequest('POST', ['media'])).toBe(true);
    expect(isAllowedApiRequest('GET', ['media', 'abc', 'file'])).toBe(true);
    expect(isAllowedApiRequest('PUT', ['media', 'abc', 'rights'])).toBe(true);
    expect(isAllowedApiRequest('DELETE', ['media', 'abc'])).toBe(true);
    expect(isAllowedApiRequest('GET', ['public', 'media', 'abc', 'card'])).toBe(false);
  });
  it('keeps internal, public, health and unknown paths out, and rejects traversal', () => {
    for (const path of [['internal', 'schedules', 'x', 'publish'], ['public', 'news'], ['health', 'ready'], ['config'], ['config', 'secrets'], [], ['news', '..', 'internal'], ['news', '.%2e'], ['news', 'a/b'], ['news', 'a b'], ['x', 'y']]) {
      expect(isAllowedApiRequest('GET', path), JSON.stringify(path)).toBe(false);
    }
    expect(isAllowedApiRequest('PATCH', ['news'])).toBe(false);
    expect(isAllowedApiRequest('GET', ['news', 'a', 'b', 'c', 'd', 'e', 'f'])).toBe(false);
  });
  it('builds the upstream URL from encoded segments', () => {
    expect(apiUrl('http://api:4000/', ['news', 'a'], '?status=DRAFT')).toBe('http://api:4000/news/a?status=DRAFT');
  });
});

describe('capability-aware navigation', () => {
  const principal = (capabilities: string[]) => principalSchema.parse({ subject: 'u', roles: [], capabilities, mfa: true });
  const labels = (caps: string[]) => visibleNav(principal(caps)).map((n) => n.label);
  it('shows only what the person can use', () => {
    expect(labels(['news.edit', 'news.submit'])).toEqual(['Desk queue', 'New news item', 'Source inbox', 'Polls', 'Media library', 'People']);
    expect(labels(['media.manage'])).toEqual(['Media library']);
    expect(labels(['config.manage'])).toEqual(['Configuration']);
    expect(labels([])).toEqual([]);
    expect(labels(['news.publish'])).toEqual(['Desk queue', 'Polls', 'Publishing calendar']);
    expect(labels(['analytics.read'])).toEqual(['Analytics']);
  });
  it('groups the menu under headings and leaves out empty ones', () => {
    const grouped = groupedNav(visibleNav(principal(['news.edit', 'analytics.read', 'user.manage'])));
    expect(grouped.map((g) => g.group)).toEqual(['Newsroom', 'Library', 'Insights', 'Admin']);
    expect(grouped[0]!.items.map((i) => i.label)).toEqual(['Desk queue', 'New news item', 'Source inbox', 'Polls']);
    expect(groupedNav(visibleNav(principal(['media.manage']))).map((g) => g.group)).toEqual(['Library']);
    expect(groupedNav([])).toEqual([]);
  });
});

describe('formatting', () => {
  it('formats times in Dhaka and relative times', () => {
    expect(formatDateTime('2026-10-21T10:00:00Z')).toContain('16:00');
    expect(formatDateTime(null)).toBe('—');
    const now = Date.parse('2026-10-21T12:00:00Z');
    expect(relativeTime('2026-10-21T11:59:50Z', now)).toBe('just now');
    expect(relativeTime('2026-10-21T11:30:00Z', now)).toBe('30 minutes ago');
    expect(relativeTime('2026-10-21T10:00:00Z', now)).toBe('2 hours ago');
    expect(relativeTime('2026-10-19T12:00:00Z', now)).toBe('2 days ago');
  });
  it('names the three formats', () => {
    expect(['news', 'analysis', 'opinion'].map((f) => formatLabel(f as 'news'))).toEqual(['News', 'Analysis', 'Opinion']);
  });
  it('picks an English title first, then any locale', () => {
    expect(pickTitle({ 'bn-BD': 'ক', en: 'A' })).toEqual({ text: 'A', locale: 'en' });
    expect(pickTitle({ 'bn-BD': 'ক' })).toEqual({ text: 'ক', locale: 'bn-BD' });
    expect(pickTitle({})).toBeNull();
    expect(statusTone('PUBLISHED')).toBe('good');
  });
});

describe('media helpers', () => {
  const base = { license: null, attribution: null, rightsExpiresAt: null, permittedChannels: ['web' as const] };
  const now = Date.parse('2026-10-21T00:00:00Z');

  it('reports the same readiness the API will enforce', () => {
    expect(rightsStatus(base, now)).toEqual({ label: 'Needs credit or licence', tone: 'warn', ready: false });
    expect(rightsStatus({ ...base, license: 'CC0 1.0' }, now)).toMatchObject({ ready: true, tone: 'good' });
    expect(rightsStatus({ ...base, attribution: 'Photo: A' }, now).ready).toBe(true);
    expect(rightsStatus({ ...base, license: 'x', permittedChannels: ['social'] }, now)).toMatchObject({ ready: false, label: 'Not cleared for the web' });
    expect(rightsStatus({ ...base, license: 'x', rightsExpiresAt: '2026-10-20T00:00:00Z' }, now)).toMatchObject({ ready: false, tone: 'bad' });
    expect(rightsStatus({ ...base, license: 'x', rightsExpiresAt: '2026-11-01T00:00:00Z' }, now).ready).toBe(true);
  });

  it('builds proxy URLs and readable sizes', () => {
    expect(mediaFileUrl('abc', 'thumb')).toBe('/api/media/abc/file?variant=thumb');
    expect(mediaFileUrl('a/b')).toBe('/api/media/a%2Fb/file?variant=card');
    expect([formatBytes(900), formatBytes(2048), formatBytes(5 * 1024 * 1024)]).toEqual(['900 B', '2 KB', '5.0 MB']);
  });

  it('treats a picked date as the end of that day in Dhaka', () => {
    expect(expiryFromDate('2027-01-31')).toBe('2027-01-31T17:59:59.000Z');
    expect(expiryFromDate('')).toBeNull();
    expect(dateFromExpiry('2027-01-31T17:59:59.000Z')).toBe('2027-01-31');
    expect(dateFromExpiry(null)).toBe('');
  });
});

describe('who did it', () => {
  const id = 'ccc4af8b-79d6-4f53-87ec-9202ff7aa948';
  const gone = '11111111-1111-4111-8111-111111111111';
  it('shows names for accounts, never raw ids', () => {
    const nameOf = makeNamer({ [id]: 'Rima Akter' });
    expect(nameOf(id)).toBe('Rima Akter');
    expect(nameOf(gone)).toBe('Former account');
    expect(nameOf('dev-idp|admin')).toBe('dev-idp|admin');
    expect(nameOf(null)).toBe('System');
  });
  it('collects each account id once', () => {
    expect(accountIds([id, id, null, 'system', gone])).toEqual([id, gone]);
  });
});

describe('leaving a page with unsaved text', () => {
  const here = { origin: 'http://localhost:3100', pathname: '/news/1', search: '' };
  const click = (over: Partial<Parameters<typeof leavesPage>[0]> = {}) =>
    leavesPage({ href: '/', target: null, download: false, button: 0, ctrl: false, meta: false, shift: false, alt: false, defaultPrevented: false, ...over }, here);
  it('asks when a link goes to another page of the app', () => {
    expect(click()).toBe(true);
    expect(click({ href: 'http://localhost:3100/media?x=1' })).toBe(true);
    expect(click({ href: '/news/1?tab=comments' })).toBe(true);
  });
  it('does not ask when the page stays or opens elsewhere', () => {
    expect(click({ href: '/news/1' })).toBe(false);
    expect(click({ href: '#timeline-h' })).toBe(false);
    expect(click({ href: 'https://example.org/x' })).toBe(false);
    expect(click({ target: '_blank' })).toBe(false);
    expect(click({ download: true })).toBe(false);
    expect(click({ meta: true })).toBe(false);
    expect(click({ ctrl: true })).toBe(false);
    expect(click({ button: 1 })).toBe(false);
    expect(click({ href: null })).toBe(false);
    expect(click({ defaultPrevented: true })).toBe(false);
  });
});

describe('the account page in plain words', () => {
  it('names a device from its browser description', () => {
    expect(deviceLabel('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36')).toBe('Chrome on macOS');
    expect(deviceLabel('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0 Safari/537.36 Edg/130.0')).toBe('Edge on Windows');
    expect(deviceLabel('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile Safari/604.1')).toBe('Safari on iOS');
    expect(deviceLabel('Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0')).toBe('Firefox on Linux');
    expect(deviceLabel('curl/8.0')).toBe('Unknown device');
    expect(deviceLabel(null)).toBe('Unknown device');
  });
  it('lists what a person can do, in a fixed order, and shows an unknown permission as it is', () => {
    expect(describeAccess(['news.publish', 'news.edit', 'future.thing'])).toEqual(['Write and edit news', 'Publish and schedule news', 'future.thing']);
    expect(describeAccess([])).toEqual([]);
  });
  it('words activity so a stranger\'s attempt reads as one, and flags what needs a look', () => {
    expect(describeActivity({ action: 'auth.sign_in', bySelf: true, detail: null })).toBe('Signed in');
    expect(describeActivity({ action: 'auth.sign_in', bySelf: true, detail: 'password only' })).toBe('Signed in with a password only');
    expect(describeActivity({ action: 'auth.sign_in_failed', bySelf: false, detail: 'locked' })).toBe('A sign-in attempt failed: the account was locked');
    expect(describeActivity({ action: 'auth.session_revoked', bySelf: true, detail: '2 other sign-ins' })).toBe('Signed out 2 other sign-ins');
    expect(describeActivity({ action: 'something.new', bySelf: true, detail: null })).toBe('something.new');
    expect(isWarning('auth.sign_in_failed')).toBe(true);
    expect(isWarning('auth.sign_in')).toBe(false);
  });
});

describe('the configuration page in plain words', () => {
  it('says a window in the unit a person would', () => {
    expect(formatWindow(1)).toBe('1 second');
    expect(formatWindow(45)).toBe('45 seconds');
    expect(formatWindow(60)).toBe('minute');
    expect(formatWindow(300)).toBe('5 minutes');
    expect(formatWindow(90)).toBe('90 seconds');
    expect(formatWindow(3600)).toBe('hour');
    expect(formatWindow(7200)).toBe('2 hours');
    expect(formatWindow(86400)).toBe('day');
  });
  it('words a limit in one sentence', () => {
    expect(describeLimit(30, 60)).toBe('30 requests a minute');
    expect(describeLimit(10, 300)).toBe('10 requests every 5 minutes');
    expect(describeLimit(1, 3600)).toBe('1 request an hour');
    expect(describeLimit(5, 86400)).toBe('5 requests a day');
  });
  it('names every limit the API lists, and falls back to the key for an unknown one', () => {
    for (const key of ['login', 'search', 'ingestion', 'upload', 'ad_redirect', 'news_view_beacon', 'newsletter_subscribe', 'card_generation', 'ai']) {
      expect(limitLabel(`rate_limit.${key}`)).not.toContain('rate_limit.');
    }
    expect(limitLabel('rate_limit.future')).toBe('rate_limit.future');
    expect(flagTitle('ai.assist')).toBe('Writing help (Gemini)');
    expect(flagTitle('x.y')).toBe('x.y');
  });
});
