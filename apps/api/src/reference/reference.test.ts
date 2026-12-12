import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startTestApp } from '../test-harness';

const adminUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!adminUrl)('reference data (database)', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  beforeAll(async () => {
    t = await startTestApp(adminUrl!);
  });
  afterAll(() => t?.close());

  const get = (url: string, roles = ['reporter']) => t.call({ method: 'GET', url, roles });

  it('returns display names for account ids and nothing else about them', async () => {
    const { rows } = await t.db.pool.query<{ id: string }>(`INSERT INTO app_user (email, display_name) VALUES ('rima@example.org', 'Rima Akter') RETURNING id`);
    const id = rows[0]!.id;
    const none = '00000000-0000-4000-8000-000000000000';
    const res = await get(`/reference/staff-names?ids=${id},${none}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ [id]: 'Rima Akter' });
    expect((await get('/reference/staff-names')).body).toEqual({});
    expect((await get('/reference/staff-names?ids=not-a-uuid')).status).toBe(400);
    expect((await get('/reference/staff-names', ['analyst'])).status).toBe(403);
  });

  it('lists desks, locales and categories for editorial staff only', async () => {
    const desks = await get('/reference/desks');
    expect(desks.status).toBe(200);
    expect(desks.body.map((d: any) => d.key)).toEqual(['data-research', 'health-science', 'jessore-news', 'opinion']);
    expect((await get('/reference/locales')).body.map((l: any) => l.code)).toEqual(['bn-BD', 'en']);

    const cats = await get('/reference/categories');
    expect(cats.body).toHaveLength(5);
    expect(cats.body[0]).toMatchObject({ key: 'geopolitics', labels: [{ locale: 'bn-BD', name: 'ভূরাজনীতি ও কূটনীতি' }, { locale: 'en', name: 'Geopolitics and Diplomacy' }] });

    for (const url of ['/reference/desks', '/reference/locales', '/reference/categories', '/contributors']) {
      expect((await get(url, ['analyst'])).status).toBe(403);
      expect((await t.anonymous('GET', url)).statusCode).toBe(401);
    }
  });

  it('hides inactive desks', async () => {
    await t.db.pool.query(`UPDATE desk SET active = false WHERE key = 'opinion'`);
    expect((await get('/reference/desks')).body.map((d: any) => d.key)).not.toContain('opinion');
  });

  it('creates and searches contributors without exposing contact details', async () => {
    const made = await t.call({ method: 'POST', url: '/contributors', roles: ['reporter'], body: { displayName: 'Rina Akter', bio: 'Politics reporter' } });
    expect(made.status).toBe(201);
    // Creating returns the newsroom profile (news.edit only); the picker list below stays public-safe.
    expect(made.body).toMatchObject({ id: expect.any(String), kind: 'person', displayName: 'Rina Akter', bio: 'Politics reporter', imageId: null, usageCount: 0 });
    await t.call({ method: 'POST', url: '/contributors', roles: ['reporter'], body: { displayName: '100% Real_Name', kind: 'organization' } });

    expect((await get('/contributors?query=rina')).body.map((c: any) => c.displayName)).toEqual(['Rina Akter']);
    expect((await get('/contributors?query=%25')).body.map((c: any) => c.displayName)).toEqual(['100% Real_Name']);
    expect((await get('/contributors?query=_')).body.map((c: any) => c.displayName)).toEqual(['100% Real_Name']);
    expect((await get('/contributors')).body.length).toBe(2);
    expect(JSON.stringify((await get('/contributors')).body)).not.toContain('contact');

    expect((await t.call({ method: 'POST', url: '/contributors', roles: ['fact_checker'], body: { displayName: 'x' } })).status).toBe(403);
    expect((await t.call({ method: 'POST', url: '/contributors', roles: ['reporter'], body: { displayName: '  ' } })).status).toBe(400);
    const trail = await t.db.pool.query(`SELECT actor_id FROM audit_event WHERE action = 'contributor.create'`);
    expect(trail.rowCount).toBe(2);
  });
});
