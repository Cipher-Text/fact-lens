import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { INTERNAL_TOKEN_HEADER } from '@fact-lens/contracts';
import type { Mail } from '../mail/mailer';
import { ScheduleNoticeService } from '../news/schedule-notice.service';
import { startTestApp, TEST_INTERNAL_TOKEN } from '../test-harness';

const adminUrl = process.env.TEST_DATABASE_URL;
const doc = (text: string) => ({ type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

describe.skipIf(!adminUrl)('internal scheduled publish (database)', () => {
  let t: Awaited<ReturnType<typeof startTestApp>>;
  let off: Awaited<ReturnType<typeof startTestApp>>;
  let deskId: string;
  let authorId: string;
  const sent: Mail[] = [];

  beforeAll(async () => {
    t = await startTestApp(adminUrl!, { mailer: { send: async (mail) => { sent.push(mail); } } });
    off = await startTestApp(adminUrl!, { internalToken: null });
    deskId = (await t.db.pool.query(`SELECT id FROM desk WHERE key = 'opinion'`)).rows[0].id;
    authorId = (await t.db.pool.query(`INSERT INTO contributor (display_name) VALUES ('A. Writer') RETURNING id`)).rows[0].id;
  });
  afterAll(async () => {
    await t?.close();
    await off?.close();
  });

  const move = (id: string, to: string, roles: string[], extra: object = {}) =>
    t.call({ method: 'POST', url: `/news/${id}/transitions`, roles, body: { to, ...extra } });

  /** A news item moved to SCHEDULED, with its schedule forced to be due (or not). */
  async function scheduled(slug: string, due = true) {
    const id = (await t.call({ method: 'POST', url: '/news', roles: ['reporter'], body: { locale: 'en', title: slug, slug, deskId } })).body.news.id as string;
    await t.call({ method: 'PUT', url: `/news/${id}/translations/en`, roles: ['reporter'], body: { title: slug, body: doc('text'), slug, expectedVersion: 1 } });
    await t.call({ method: 'PUT', url: `/news/${id}/meta`, roles: ['reporter'], body: { contributors: [{ contributorId: authorId, role: 'author' }] } });
    await move(id, 'EDITOR_REVIEW', ['reporter']);
    await move(id, 'READY', ['fact_checker']);
    const when = new Date(Date.now() + 3600_000).toISOString();
    const res = await move(id, 'SCHEDULED', ['managing_editor'], { schedule: { scheduledFor: when, timeZone: 'Asia/Dhaka' } });
    expect(res.status).toBe(201);
    const row = await t.db.pool.query(`SELECT id FROM publishing_schedule WHERE news_id = $1 AND status = 'pending'`, [id]);
    const scheduleId = row.rows[0].id as string;
    if (due) await t.db.pool.query(`UPDATE publishing_schedule SET scheduled_for = now() - interval '1 minute' WHERE id = $1`, [scheduleId]);
    return { id, scheduleId, slug };
  }

  const publish = (scheduleId: string, token: string | null = TEST_INTERNAL_TOKEN, app = t.app) =>
    app.inject({
      method: 'POST', url: `/internal/schedules/${scheduleId}/publish`,
      headers: token === null ? {} : { [INTERNAL_TOKEN_HEADER]: token },
    });
  const status = async (id: string) => (await t.db.pool.query('SELECT status FROM news WHERE id = $1', [id])).rows[0].status;
  const outbox = async (id: string) =>
    (await t.db.pool.query(`SELECT event_type FROM outbox_event WHERE aggregate_id = $1 ORDER BY id`, [id])).rows.map((r) => r.event_type);

  it('rejects calls without the internal secret, and is off when none is configured', async () => {
    const { scheduleId } = await scheduled('guarded');
    expect((await publish(scheduleId, null)).statusCode).toBe(401);
    expect((await publish(scheduleId, 'wrong-token-wrong-token-wrong-token')).statusCode).toBe(401);
    const bearer = await t.app.inject({
      method: 'POST', url: `/internal/schedules/${scheduleId}/publish`, headers: { authorization: `Bearer ${TEST_INTERNAL_TOKEN}` },
    });
    expect(bearer.statusCode).toBe(401);
    expect((await publish(scheduleId, TEST_INTERNAL_TOKEN, off.app)).statusCode).toBe(503);
    expect((await t.db.pool.query(`SELECT status FROM publishing_schedule WHERE id = $1`, [scheduleId])).rows[0].status).toBe('pending');
  });

  it('publishes a due schedule once, as the system, and records audit and outbox', async () => {
    const { id, scheduleId, slug } = await scheduled('goes-live');
    expect((await t.anonymous('GET', `/public/news/en/${slug}`)).statusCode).toBe(404);

    const first = await publish(scheduleId);
    expect(first.statusCode).toBe(200);
    expect(first.json()).toEqual({ result: 'published', newsId: id });
    expect(await status(id)).toBe('PUBLISHED');
    expect((await t.anonymous('GET', `/public/news/en/${slug}`)).statusCode).toBe(200);
    expect((await t.db.pool.query(`SELECT status, executed_at FROM publishing_schedule WHERE id = $1`, [scheduleId])).rows[0]).toMatchObject({ status: 'published' });

    const trail = await t.db.pool.query(`SELECT actor_type, actor_id, previous_state, new_state, reason FROM audit_event WHERE news_id = $1 AND new_state = 'PUBLISHED'`, [id]);
    expect(trail.rows).toEqual([{ actor_type: 'system', actor_id: 'system:scheduler', previous_state: 'SCHEDULED', new_state: 'PUBLISHED', reason: 'scheduled publish' }]);
    expect(await outbox(id)).toEqual(['news.published']);

    const again = await publish(scheduleId);
    expect(again.json()).toEqual({ result: 'already_published', newsId: id });
    expect(await outbox(id)).toEqual(['news.published']);
  });

  it('does nothing before the schedule is due', async () => {
    const { id, scheduleId } = await scheduled('too-early', false);
    expect((await publish(scheduleId)).json()).toMatchObject({ result: 'not_due', newsId: id });
    expect(await status(id)).toBe('SCHEDULED');
  });

  it('sends the news item back to READY and reports it when publishing fails', async () => {
    const a = await scheduled('contested');
    const other = (await t.call({ method: 'POST', url: '/news', roles: ['reporter'], body: { locale: 'en', title: 'B', slug: 'contested-b', deskId } })).body.news.id as string;
    await t.call({ method: 'PUT', url: `/news/${other}/translations/en`, roles: ['reporter'], body: { title: 'B', body: doc('b'), slug: 'contested', expectedVersion: 1 } });
    await t.call({ method: 'PUT', url: `/news/${other}/meta`, roles: ['reporter'], body: { contributors: [{ contributorId: authorId, role: 'author' }] } });
    await move(other, 'EDITOR_REVIEW', ['reporter']);
    await move(other, 'READY', ['fact_checker']);
    expect((await move(other, 'PUBLISHED', ['managing_editor'])).status).toBe(201);

    const res = await publish(a.scheduleId);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ result: 'failed', newsId: a.id });
    expect(res.json().detail).toContain('slug');
    expect(await status(a.id)).toBe('READY');
    expect((await t.db.pool.query(`SELECT status, last_error FROM publishing_schedule WHERE id = $1`, [a.scheduleId])).rows[0]).toMatchObject({ status: 'failed' });
    expect(await outbox(a.id)).toEqual(['news.schedule_failed']);
    expect((await t.db.pool.query(`SELECT count(*)::int AS n FROM news_slug WHERE news_id = $1`, [a.id])).rows[0].n).toBe(0);
    expect((await t.anonymous('GET', '/public/news/en/contested')).json().id).toBe(other);
    expect((await publish(a.scheduleId)).json()).toMatchObject({ result: 'failed' });
  });

  it('refuses to publish a schedule whose editor has lost the publish right since scheduling', async () => {
    const a = await scheduled('rights-gone');
    // The editor who scheduled it is a backend account that holds the publish capability.
    const editorId = (await t.db.pool.query(
      `INSERT INTO app_user (email, display_name, password_hash, status) VALUES ('scheduler@example.org', 'Scheduler', 'not-verified-in-this-test', 'active') RETURNING id`)).rows[0].id as string;
    await t.db.pool.query(`INSERT INTO app_role (key, name) VALUES ('scheduler_test_role', 'Scheduler test') ON CONFLICT DO NOTHING`);
    await t.db.pool.query(`INSERT INTO app_role_capability (role_key, capability) VALUES ('scheduler_test_role', 'news.publish') ON CONFLICT DO NOTHING`);
    await t.db.pool.query('INSERT INTO user_role (user_id, role_key) VALUES ($1, $2)', [editorId, 'scheduler_test_role']);
    await t.db.pool.query('UPDATE publishing_schedule SET created_by = $2 WHERE id = $1', [a.scheduleId, editorId]);
    // The right is taken away before the schedule falls due.
    await t.db.pool.query('DELETE FROM user_role WHERE user_id = $1', [editorId]);

    const res = await publish(a.scheduleId);
    expect(res.json()).toMatchObject({
      result: 'failed', newsId: a.id, detail: 'The editor who scheduled this no longer has the rights to publish it',
    });
    expect(await status(a.id)).toBe('READY');
    expect(await outbox(a.id)).toEqual(['news.schedule_failed']);
  });

  it('lists waiting and failed schedules for the calendar, and drops a failure once the item is scheduled again', async () => {
    const calendar = async (newsId: string) => (await t.call({ method: 'GET', url: `/news/schedules?newsId=${newsId}`, roles: ['reporter'] })).body;
    const a = await scheduled('on-the-calendar', false);
    expect(await calendar(a.id)).toMatchObject({ upcoming: [{ scheduleId: a.scheduleId, newsId: a.id, titles: { en: 'on-the-calendar' }, failureReason: null }], failed: [] });

    // Made by an account that holds no publish right, so publishing it now fails.
    const nobody = (await t.db.pool.query(
      `INSERT INTO app_user (email, display_name, password_hash, status) VALUES ('nobody@example.org', 'Former Editor', 'not-verified-in-this-test', 'active') RETURNING id`)).rows[0].id as string;
    await t.db.pool.query(`UPDATE publishing_schedule SET scheduled_for = now() - interval '1 minute', created_by = $2 WHERE id = $1`, [a.scheduleId, nobody]);
    expect((await publish(a.scheduleId)).json()).toMatchObject({ result: 'failed' });
    const failed = await calendar(a.id);
    expect(failed.upcoming).toEqual([]);
    expect(failed.failed).toMatchObject([{ scheduleId: a.scheduleId, failureReason: expect.any(String), scheduledBy: 'Former Editor' }]);

    const when = new Date(Date.now() + 7200_000).toISOString();
    expect((await move(a.id, 'SCHEDULED', ['managing_editor'], { schedule: { scheduledFor: when, timeZone: 'Asia/Dhaka' } })).status).toBe(201);
    expect(await calendar(a.id)).toMatchObject({ upcoming: [{ scheduledFor: when }], failed: [] });
    expect((await t.call({ method: 'GET', url: '/news/schedules', roles: ['analyst'] })).status).toBe(403);
  });

  it('skips a cancelled schedule and a news item that is no longer scheduled', async () => {
    const a = await scheduled('changed-mind');
    expect((await move(a.id, 'READY', ['managing_editor'])).status).toBe(201);
    expect((await publish(a.scheduleId)).json()).toMatchObject({ result: 'cancelled' });
    expect(await status(a.id)).toBe('READY');

    const b = await scheduled('withdrawn');
    expect((await move(b.id, 'ARCHIVED', ['managing_editor'], { reason: 'Legal request' })).status).toBe(201);
    expect((await publish(b.scheduleId)).json()).toMatchObject({ result: 'cancelled' });
    expect(await status(b.id)).toBe('ARCHIVED');

    const c = await scheduled('drifted');
    await t.db.pool.query(`UPDATE news SET status = 'READY' WHERE id = $1`, [c.id]);
    const res = await publish(c.scheduleId);
    expect(res.json()).toMatchObject({ result: 'cancelled', detail: 'news is READY' });
  });

  it('does not deadlock when an editor cancels while the scheduled publish is starting', async () => {
    const { id, scheduleId } = await scheduled('cancel-race');
    const editor = await t.db.pool.connect();
    try {
      // A manual transition locks the news item first and touches its schedule second.
      await editor.query('BEGIN');
      await editor.query('SELECT id FROM news WHERE id = $1 FOR UPDATE', [id]);
      const publishing = publish(scheduleId).then((res) => res);
      // Wait until the scheduled publish is blocked behind that lock.
      await expect.poll(async () => (await t.db.pool.query(
        `SELECT count(*)::int AS n FROM pg_stat_activity WHERE datname = current_database() AND wait_event_type = 'Lock'`)).rows[0].n,
      { interval: 20, timeout: 5000 }).toBeGreaterThan(0);
      await editor.query(`UPDATE publishing_schedule SET status = 'cancelled' WHERE news_id = $1 AND status = 'pending'`, [id]);
      await editor.query(`UPDATE news SET status = 'READY' WHERE id = $1`, [id]);
      await editor.query('COMMIT');

      const res = await publishing;
      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ result: 'cancelled', newsId: id });
      expect(await status(id)).toBe('READY');
    } finally {
      await editor.query('ROLLBACK');
      editor.release();
    }
  });

  it('reschedules in one step, under the rights of whoever moved it', async () => {
    const { id, scheduleId } = await scheduled('moved', false);
    const calendar = async (roles: string[]) => (await t.call({ method: 'GET', url: `/news/schedules?newsId=${id}`, roles })).body;
    const reschedule = (body: object, roles = ['managing_editor']) => t.call({ method: 'PUT', url: `/news/${id}/schedule`, roles, body });
    const when = new Date(Date.now() + 7200_000).toISOString();
    const request = { scheduleId, scheduledFor: when, timeZone: 'Asia/Dhaka' };

    expect((await calendar(['reporter'])).upcoming).toMatchObject([{ canChange: false }]);
    expect((await calendar(['managing_editor'])).upcoming).toMatchObject([{ canChange: true }]);
    expect((await reschedule(request, ['reporter'])).status).toBe(403);
    expect((await reschedule({ ...request, scheduledFor: new Date(Date.now() - 1000).toISOString() })).status).toBe(400);

    expect((await reschedule(request)).status).toBe(200);
    expect(await status(id)).toBe('SCHEDULED');
    const after = (await calendar(['managing_editor'])).upcoming;
    expect(after).toMatchObject([{ scheduledFor: when }]);
    expect(after[0].scheduleId).not.toBe(scheduleId);
    expect((await publish(scheduleId)).json()).toMatchObject({ result: 'cancelled' });
    const audit = await t.db.pool.query(`SELECT count(*)::int AS n FROM audit_event WHERE news_id = $1 AND action = 'news.reschedule'`, [id]);
    expect(audit.rows[0].n).toBe(1);

    // A page that still shows the old time cannot move the new schedule.
    expect((await reschedule(request)).status).toBe(409);
  });

  it('keeps the old time when the item is no longer ready to publish', async () => {
    const { id, scheduleId } = await scheduled('not-ready-now', false);
    await t.db.pool.query('DELETE FROM news_contributor WHERE news_id = $1', [id]);
    const res = await t.call({ method: 'PUT', url: `/news/${id}/schedule`, roles: ['managing_editor'],
      body: { scheduleId, scheduledFor: new Date(Date.now() + 7200_000).toISOString(), timeZone: 'Asia/Dhaka' } });
    expect(res.status).toBe(422);
    expect((await t.db.pool.query('SELECT status FROM publishing_schedule WHERE id = $1', [scheduleId])).rows[0].status).toBe('pending');
  });

  it('emails the active editor who scheduled a publish that failed', async () => {
    const notify = (scheduleId: string, token: string = TEST_INTERNAL_TOKEN) => t.app.inject({
      method: 'POST', url: `/internal/schedules/${scheduleId}/notify-failure`, headers: { [INTERNAL_TOKEN_HEADER]: token },
    });
    const { id, scheduleId } = await scheduled('tell-me', false);
    expect((await notify(scheduleId, 'wrong-token-wrong-token-wrong-token')).statusCode).toBe(401);
    expect((await notify(scheduleId)).json()).toEqual({ result: 'not_failed' });

    const editorId = (await t.db.pool.query(
      `INSERT INTO app_user (email, display_name, password_hash, status) VALUES ('told@example.org', 'Told', 'not-verified-in-this-test', 'active') RETURNING id`)).rows[0].id as string;
    await t.db.pool.query(`UPDATE publishing_schedule SET status = 'failed', last_error = 'The slug is taken', created_by = $2 WHERE id = $1`, [scheduleId, editorId]);

    expect((await notify(scheduleId)).json()).toEqual({ result: 'sent' });
    expect(sent).toMatchObject([{ to: 'told@example.org', subject: 'Scheduled publish failed: tell-me', idempotencyKey: `schedule-failed:${scheduleId}` }]);
    expect(sent[0]!.text).toContain('The slug is taken');
    expect(sent[0]!.text).toContain(`/news/${id}`);

    const mailOff = new ScheduleNoticeService(t.db.pool, null, { newsroomUrl: null });
    expect(await mailOff.notifyFailure(scheduleId)).toEqual({ result: 'mail_off' });
    await t.db.pool.query(`UPDATE app_user SET status = 'disabled' WHERE id = $1`, [editorId]);
    expect((await notify(scheduleId)).json()).toEqual({ result: 'no_recipient' });
    expect(sent).toHaveLength(1);
  });

  it('publishes exactly once when called twice at the same time', async () => {
    const { id, scheduleId } = await scheduled('double-tap');
    const results = await Promise.all([publish(scheduleId), publish(scheduleId)]);
    expect(results.map((r) => r.json().result).sort()).toEqual(['already_published', 'published']);
    expect(await outbox(id)).toEqual(['news.published']);
  });

  it('answers 404 for an unknown schedule and 400 for a malformed id', async () => {
    expect((await publish('0b6c9a52-6f0c-4f3e-9a0c-7d1a2f6d5e11')).statusCode).toBe(404);
    expect((await publish('not-a-uuid')).statusCode).toBe(400);
  });
});
