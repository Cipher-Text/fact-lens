import { describe, expect, it } from 'vitest';
import { chooseAd, matches, type AdCandidate } from './ad-selection';
import { signClick, verifyClick } from './ads-redirect';
import { afterAll, beforeAll } from 'vitest';
import { startTestApp } from '../test-harness';
import { makeImage } from '../media/test-images';

const SECRET = 'test-ads-redirect-secret-0123456789';
const ad = (over: Partial<AdCandidate> = {}): AdCandidate => ({
  id: 'a1', mediaAssetId: 'm1', title: 'x', openInNewTab: true, weight: 1, deviceTarget: 'all', locale: null, categoryIds: [], ...over,
});
const ctx = { device: 'mobile' as const, locale: 'en', categoryId: null };

describe('ad selection rules (pure, G4)', () => {
  it('shows an untargeted ad everywhere and a targeted one only where it matches', () => {
    expect(matches(ad(), ctx)).toBe(true);
    expect(matches(ad({ deviceTarget: 'desktop' }), ctx)).toBe(false);
    expect(matches(ad({ deviceTarget: 'mobile' }), ctx)).toBe(true);
    expect(matches(ad({ locale: 'bn-BD' }), ctx)).toBe(false);
    expect(matches(ad({ categoryIds: ['c1'] }), ctx)).toBe(false);
    expect(matches(ad({ categoryIds: ['c1'] }), { ...ctx, categoryId: 'c1' })).toBe(true);
  });

  it('treats a reader who gives no device, locale or category as matching only untargeted ads', () => {
    const none = { device: null, locale: null, categoryId: null };
    expect(matches(ad(), none)).toBe(true);
    expect(matches(ad({ deviceTarget: 'mobile' }), none)).toBe(false);
    expect(matches(ad({ locale: 'en' }), none)).toBe(false);
  });

  it('chooses by weight, and returns nothing when no ad matches', () => {
    const heavy = ad({ id: 'heavy', weight: 3 });
    const light = ad({ id: 'light', weight: 1 });
    expect(chooseAd([heavy, light], ctx, () => 0)).toBe(heavy);
    expect(chooseAd([heavy, light], ctx, () => 0.99)).toBe(light);
    expect(chooseAd([ad({ deviceTarget: 'desktop' })], ctx)).toBeNull();
    expect(chooseAd([], ctx)).toBeNull();
  });
});

describe('ad click links (pure, G4)', () => {
  const now = Date.UTC(2027, 0, 1, 12);
  it('accepts a genuine, unexpired link and returns its ad', () => {
    expect(verifyClick(signClick('ad-1', now + 60_000, SECRET), SECRET, now)).toBe('ad-1');
  });
  it('refuses a link past its expiry, a link signed with another secret, and a tampered link', () => {
    expect(verifyClick(signClick('ad-1', now - 1, SECRET), SECRET, now)).toBeNull();
    expect(verifyClick(signClick('ad-1', now + 60_000, 'another-secret-0123456789abcdefgh'), SECRET, now)).toBeNull();
    const token = signClick('ad-1', now + 60_000, SECRET);
    const [payload, sig] = token.split('.');
    const forged = Buffer.from(JSON.stringify({ adId: 'ad-2', exp: now + 60_000 })).toString('base64url');
    expect(verifyClick(`${forged}.${sig}`, SECRET, now)).toBeNull();
    expect(verifyClick(`${payload}x.${sig}`, SECRET, now)).toBeNull();
  });
  it('never throws on a malformed token', () => {
    for (const bad of ['', 'nodot', '.', 'a.', '.b', 'a.b.c', 'e30.']) {
      expect(verifyClick(bad, SECRET, now)).toBeNull();
    }
  });
});

const adminUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!adminUrl)('ad selection and click redirect (database, G4)', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  let adId: string;
  let mediaId: string;

  beforeAll(async () => {
    t = await startTestApp(adminUrl!);
    const adv = (await t.db.pool.query(`INSERT INTO advertiser (name) VALUES ('Shop') RETURNING id`)).rows[0].id;
    const camp = (await t.db.pool.query(
      `INSERT INTO ad_campaign (advertiser_id, name, status) VALUES ($1, 'Spring', 'active') RETURNING id`, [adv])).rows[0].id;
    const photo = await t.upload(await makeImage('jpeg', 1200, 800), { filename: 'ad.jpg' });
    mediaId = photo.body.id;
    await t.db.pool.query(`UPDATE media_asset SET permitted_channels = '{web}' WHERE id = $1`, [mediaId]);
    const placement = (await t.db.pool.query(`SELECT id FROM ad_placement WHERE key = 'ad-top'`)).rows[0].id;
    adId = (await t.db.pool.query(
      `INSERT INTO ad (campaign_id, placement_id, title, format, media_asset_id, target_url)
       VALUES ($1, $2, 'Spring offer', 'image', $3, 'https://shop.example/offer') RETURNING id`,
      [camp, placement, mediaId])).rows[0].id;
    await t.db.pool.query(`INSERT INTO feature_flag (key, enabled, description, updated_by) VALUES ('ads.serving', true, 'test', 'test'),
      ('ads.redirect', true, 'test', 'test') ON CONFLICT (key) DO UPDATE SET enabled = true`);
  });
  afterAll(() => t?.close());

  it('serves the live ad for its placement, with a signed click link and the image path', async () => {
    const res = await t.anonymous('GET', '/public/ads/ad-top?device=mobile&locale=en');
    expect(res.statusCode).toBe(200);
    const body = JSON.parse(res.body);
    expect(body.ad).toMatchObject({ id: adId, title: 'Spring offer', imageUrl: `/public/media/${mediaId}/card`, openInNewTab: true });
    expect(body.ad.clickUrl.startsWith('/api/ads/go?t=')).toBe(true);
    expect(JSON.stringify(body)).not.toContain('shop.example');
  });

  it('answers with no ad when the placement has none, and for an unknown placement', async () => {
    expect(JSON.parse((await t.anonymous('GET', '/public/ads/ad-rail?device=mobile&locale=en')).body)).toEqual({ ad: null });
    expect(JSON.parse((await t.anonymous('GET', '/public/ads/no-such-slot')).body)).toEqual({ ad: null });
  });

  it('sends a reader with a genuine link to the stored target', async () => {
    const token = signClick(adId, Date.now() + 60_000, SECRET);
    const res = await t.anonymous('GET', `/ads/go?t=${encodeURIComponent(token)}`);
    expect(res.statusCode).toBe(302);
    expect(res.headers.location).toBe('https://shop.example/offer');
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('answers 404 for a tampered, expired or missing link, and for an inactive ad', async () => {
    const token = signClick(adId, Date.now() + 60_000, SECRET);
    expect((await t.anonymous('GET', `/ads/go?t=${encodeURIComponent(token)}x`)).statusCode).toBe(404);
    expect((await t.anonymous('GET', `/ads/go?t=${encodeURIComponent(signClick(adId, Date.now() - 1, SECRET))}`)).statusCode).toBe(404);
    expect((await t.anonymous('GET', '/ads/go')).statusCode).toBe(404);
    await t.db.pool.query(`UPDATE ad SET active = false WHERE id = $1`, [adId]);
    try {
      expect((await t.anonymous('GET', `/ads/go?t=${encodeURIComponent(token)}`)).statusCode).toBe(404);
    } finally {
      await t.db.pool.query(`UPDATE ad SET active = true WHERE id = $1`, [adId]);
    }
  });

  it('refuses every click while the redirect flag is off', async () => {
    await t.db.pool.query(`UPDATE feature_flag SET enabled = false WHERE key = 'ads.redirect'`);
    try {
      const token = signClick(adId, Date.now() + 60_000, SECRET);
      expect((await t.anonymous('GET', `/ads/go?t=${encodeURIComponent(token)}`)).statusCode).toBe(404);
    } finally {
      await t.db.pool.query(`UPDATE feature_flag SET enabled = true WHERE key = 'ads.redirect'`);
    }
  });

  it('turns clicks off when the serving flag is off, without touching the placeholder path', async () => {
    await t.db.pool.query(`UPDATE feature_flag SET enabled = false WHERE key = 'ads.serving'`);
    try {
      expect(JSON.parse((await t.anonymous('GET', '/public/ads/ad-top?device=mobile&locale=en')).body)).toEqual({ ad: null });
    } finally {
      await t.db.pool.query(`UPDATE feature_flag SET enabled = true WHERE key = 'ads.serving'`);
    }
  });

  it('limits click attempts per address and counts refused attempts too', async () => {
    // A fresh app has its own Redis keys, so the clicks above do not use up this test's limit.
    const fresh = await startTestApp(adminUrl!);
    try {
      await fresh.db.pool.query(`INSERT INTO feature_flag (key, enabled, description, updated_by) VALUES ('ads.redirect', true, 'test', 'test')
        ON CONFLICT (key) DO UPDATE SET enabled = true`);
      await fresh.db.pool.query(`INSERT INTO configuration (key, scope, value, updated_by) VALUES ('rate_limit.ad_redirect', 'global', '{"limit":2,"windowSeconds":60}', 'test')
        ON CONFLICT (key, scope) DO UPDATE SET value = EXCLUDED.value`);
      const bad = `/ads/go?t=${encodeURIComponent('bogus.token')}`;
      const statuses = [];
      for (let i = 0; i < 3; i += 1) statuses.push((await fresh.anonymous('GET', bad)).statusCode);
      expect(statuses).toEqual([404, 404, 429]);
    } finally {
      await fresh.close();
    }
  });
});

describe.skipIf(!adminUrl)('click links without Redis (G4)', () => {
  it('refuses every click with 503 when Redis is not there, so guessing is not free', async () => {
    const t = await startTestApp(adminUrl!, { redisUrl: null });
    try {
      await t.db.pool.query(`INSERT INTO feature_flag (key, enabled, description, updated_by) VALUES ('ads.redirect', true, 'test', 'test')
        ON CONFLICT (key) DO UPDATE SET enabled = true`);
      const res = await t.anonymous('GET', `/ads/go?t=${encodeURIComponent(signClick('ad-x', Date.now() + 60_000, SECRET))}`);
      expect(res.statusCode).toBe(503);
    } finally {
      await t.close();
    }
  });
});
