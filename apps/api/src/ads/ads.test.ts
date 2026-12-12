import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from '../test-harness';
import { makeImage } from '../media/test-images';

const adminUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!adminUrl)('advertising admin API (database, G2)', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  let n = 0;

  beforeAll(async () => {
    t = await startTestApp(adminUrl!);
  });
  afterAll(() => t?.close());

  const call = (method: 'GET' | 'POST' | 'PUT', url: string, body?: unknown, roles = ['admin']) =>
    t.call({ method, url, roles, sub: 'admin-1', body });

  async function advertiser() {
    const res = await call('POST', '/ads/advertisers', {
      name: `Advertiser ${++n}`, website: 'https://shop.example', contactName: null, email: null, phone: null, billingInfo: null,
      status: 'active', reason: 'new booking',
    });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    return res.body.id as string;
  }

  async function campaign(advertiserId: string) {
    const res = await call('POST', '/ads/campaigns', {
      advertiserId, name: `Campaign ${++n}`, status: 'active', startAt: null, endAt: null, budget: null, reason: 'spring booking',
    });
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    return res.body.id as string;
  }

  async function placementId(key = 'ad-top') {
    const row = (await t.db.pool.query(`SELECT id FROM ad_placement WHERE key = $1`, [key])).rows[0];
    expect(row, 'placements are seeded').toBeTruthy();
    return row.id as string;
  }

  /** An uploaded image; `web` is granted or not, as the test needs. */
  async function image(permitted: string[]) {
    const photo = await t.upload(await makeImage('jpeg', 900 + ++n, 600), { filename: 'ad.jpg' });
    expect(photo.status).toBe(201);
    await t.db.pool.query(`UPDATE media_asset SET permitted_channels = $2 WHERE id = $1`, [photo.body.id, permitted]);
    return photo.body.id as string;
  }

  const adBody = (campaignId: string, placement: string, mediaAssetId: string) => ({
    campaignId, placementId: placement, title: `Ad ${++n}`, format: 'image', mediaAssetId, targetUrl: 'https://shop.example/offer',
    openInNewTab: true, priority: 0, weight: 1, deviceTarget: 'all', locale: null, categoryIds: [], active: true, reason: 'booking',
  });

  it('lets an ad whose image rights have lapsed be switched off, but not stay on or get a lapsed image', async () => {
    const campaignId = await campaign(await advertiser());
    const place = await placementId();
    const media = await image(['web']);
    const made = await call('POST', '/ads/ads', adBody(campaignId, place, media));
    expect(made.status, JSON.stringify(made.body)).toBe(201);
    await t.db.pool.query(`UPDATE media_asset SET rights_expires_at = now() - interval '1 day' WHERE id = $1`, [media]);

    const change = (over: object) => call('PUT', `/ads/ads/${made.body.id}`, { ...adBody(campaignId, place, media), expectedVersion: made.body.version, ...over });
    const stillOn = await change({ title: 'Renamed' });
    expect(stillOn.status).toBe(422);                                   // live with lapsed rights: refused
    expect(stillOn.body.error.details.reason).toBe('ad_image_rights_expired');
    const off = await change({ active: false });
    expect(off.status, JSON.stringify(off.body)).toBe(200);             // switching it off is always allowed
    expect(off.body.active).toBe(false);

    const fresh = await image(['web']);
    const swapped = await call('PUT', `/ads/ads/${made.body.id}`, { ...adBody(campaignId, place, fresh), active: false, expectedVersion: off.body.version });
    expect(swapped.status, JSON.stringify(swapped.body)).toBe(200);     // a new, cleared image is fine
    await t.db.pool.query(`UPDATE media_asset SET permitted_channels = '{}' WHERE id = $1`, [fresh]);
    const badSwap = await call('PUT', `/ads/ads/${made.body.id}`, { ...adBody(campaignId, place, fresh), active: false, mediaAssetId: media, expectedVersion: swapped.body.version });
    expect(badSwap.status).toBe(422);                                   // a changed image must itself be cleared
  });

  it('needs ads.manage for every route', async () => {
    expect((await call('GET', '/ads/advertisers', undefined, ['reporter'])).status).toBe(403);
    expect((await call('GET', '/ads/placements', undefined, ['reporter'])).status).toBe(403);
    expect((await t.anonymous('GET', '/ads/ads')).statusCode).toBe(401);
  });

  it('books an image ad for a web-cleared image and writes one audit row per change', async () => {
    const adv = await advertiser();
    const camp = await campaign(adv);
    const res = await call('POST', '/ads/ads', adBody(camp, await placementId(), await image(['web'])));
    expect(res.status, JSON.stringify(res.body)).toBe(201);
    expect(res.body).toMatchObject({ format: 'image', version: 1, active: true });
    const audit = await t.db.pool.query(`SELECT action, reason, previous_state FROM audit_event WHERE object_id = $1`, [res.body.id]);
    expect(audit.rows).toEqual([{ action: 'ad.create', reason: 'booking', previous_state: null }]);
  });

  it('refuses an image that is not cleared for the web, and writes nothing', async () => {
    const adv = await advertiser();
    const camp = await campaign(adv);
    const before = (await t.db.pool.query(`SELECT count(*)::int AS n FROM ad`)).rows[0].n;
    const res = await call('POST', '/ads/ads', adBody(camp, await placementId(), await image(['social'])));
    expect(res.status).toBe(422);
    expect(JSON.stringify(res.body)).toContain('ad_image_not_cleared_for_web');
    expect((await t.db.pool.query(`SELECT count(*)::int AS n FROM ad`)).rows[0].n).toBe(before);
  });

  it('refuses an HTML creative at launch', async () => {
    const adv = await advertiser();
    const camp = await campaign(adv);
    const res = await call('POST', '/ads/ads', { ...adBody(camp, await placementId(), await image(['web'])), format: 'html', html: '<b>x</b>' });
    expect(res.status).toBe(400);
  });

  it('refuses a campaign whose end is not after its start', async () => {
    const adv = await advertiser();
    const res = await call('POST', '/ads/campaigns', {
      advertiserId: adv, name: 'Backwards', status: 'draft', startAt: '2027-02-01T00:00:00Z', endAt: '2027-01-01T00:00:00Z', budget: null, reason: 'typo',
    });
    expect(res.status).toBe(400);
  });

  it('refuses an edit made from an old copy with 409, and an edit without a version with 400', async () => {
    const adv = await advertiser();
    const body = { name: 'Renamed', website: 'https://shop.example', contactName: null, email: null, phone: null, billingInfo: null, status: 'active', reason: 'rename' };
    const first = await call('PUT', `/ads/advertisers/${adv}`, { ...body, expectedVersion: 1 });
    expect(first.status, JSON.stringify(first.body)).toBe(200);
    expect(first.body.version).toBe(2);

    const stale = await call('PUT', `/ads/advertisers/${adv}`, { ...body, name: 'Stale', expectedVersion: 1 });
    expect(stale.status).toBe(409);
    expect((await t.db.pool.query(`SELECT name FROM advertiser WHERE id = $1`, [adv])).rows[0].name).toBe('Renamed');

    const noVersion = await call('PUT', `/ads/advertisers/${adv}`, { ...body, name: 'No version' });
    expect(noVersion.status).toBe(400);
  });

  it('keeps the placement key fixed and records the change with its reason', async () => {
    const id = await placementId('ad-band');
    const res = await call('PUT', `/ads/placements/${id}`, {
      name: 'Band (home)', description: 'Between home sections.', allowedFormats: ['image'], expectedVersion: 1, reason: 'clearer name',
    });
    expect(res.status, JSON.stringify(res.body)).toBe(200);
    expect(res.body).toMatchObject({ key: 'ad-band', name: 'Band (home)', version: 2 });
    const audit = await t.db.pool.query(`SELECT reason FROM audit_event WHERE object_id = $1 AND action = 'placement.update'`, [id]);
    expect(audit.rows).toEqual([{ reason: 'clearer name' }]);
  });

  it('serves an ad image to readers only while a live ad uses it (G3)', async () => {
    const adv = await advertiser();
    const camp = await campaign(adv);
    const media = await image(['web']);
    const made = await call('POST', '/ads/ads', adBody(camp, await placementId(), media));
    expect(made.status, JSON.stringify(made.body)).toBe(201);

    expect((await t.anonymous('GET', `/public/media/${media}/card`)).statusCode).toBe(200);

    await call('PUT', `/ads/ads/${made.body.id}`, { ...adBody(camp, await placementId(), media), active: false, expectedVersion: 1 });
    expect((await t.anonymous('GET', `/public/media/${media}/card`)).statusCode).toBe(404);
  });
});
