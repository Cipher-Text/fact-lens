import { createHash, randomUUID } from 'node:crypto';
import {
  BadRequestException, ConflictException, HttpException, Inject, Injectable, NotFoundException, UnprocessableEntityException,
} from '@nestjs/common';
import {
  bodyMediaAssetIds, defaultWorkflowPolicy, parseConfigValue, socialNetworks,
  type AvailableTransition, type Capability, type NewsFormat, type CorrectionCreate, type Principal, type PublicNews, type RevisionCreate, type NewsCreate, type NewsDetail,
  type NewsCounts, type NewsFilter, type NewsList, type NewsListQuery, type NewsMeta, type NewsStatus, type TransitionRequest,
  type RescheduleRequest, type ScheduledPublishResult, type ScheduleEntry, type ScheduleList, type TimelineEntry, type TranslationSave, type WorkflowPolicy,
} from '@fact-lens/contracts';
import type { Pool, PoolClient } from 'pg';
import { AuditService } from '../audit/audit.service';
import { AuthorizationService } from '../auth/authorization.service';
import { isPgError, type Actor } from '../common/http';
import { PG_POOL } from '../db/pool';
import { withTransaction } from '../db/transaction';
import { TaxonomyService } from '../taxonomy/taxonomy.service';
import { effectiveReadingMinutes, loadReadingRates, readingMinutesFor } from './reading-time';
import { publishIssues, reviewIssues, slugify, type RevisionSnapshot } from './validation';
import { capabilityFor, findTransition, LIVE_STATUSES, movesFrom, recordedTransition } from './workflow';

type Db = Pool | PoolClient;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface NewsRow {
  id: string; canonical_key: string; short_id: string; format: NewsFormat; status: NewsStatus; category_id: string | null; category_ids: string[]; desk_id: string | null;
  published_revision_id: string | null; published_at: Date | null; created_at: Date; updated_at: Date;
}
interface RevisionRow {
  id: string; news_id: string; revision_no: number; changed_by: string; created_at: Date; changed_at: Date; change_reason: string | null;
  submitted_at: Date | null; submitted_by: string | null; approved_at: Date | null; approved_by: string | null;
  is_correction: boolean; ai_assisted: boolean; content_hash: string | null;
}

const iso = (d: Date | null) => (d ? d.toISOString() : null);
const toNews = (r: NewsRow) => ({
  id: r.id, canonicalKey: r.canonical_key, shortId: r.short_id, format: r.format, status: r.status, categoryId: r.category_id,
  categoryIds: r.category_ids, deskId: r.desk_id,
  publishedRevisionId: r.published_revision_id, publishedAt: iso(r.published_at),
  createdAt: r.created_at.toISOString(), updatedAt: r.updated_at.toISOString(),
});
const toRevision = (r: RevisionRow) => ({
  id: r.id, newsId: r.news_id, revisionNo: r.revision_no, changedBy: r.changed_by, createdAt: r.created_at.toISOString(), changedAt: r.changed_at.toISOString(),
  changeReason: r.change_reason, submittedAt: iso(r.submitted_at), approvedAt: iso(r.approved_at),
  isCorrection: r.is_correction, aiAssisted: r.ai_assisted,
});

/**
 * The sections a request asks for: the primary one and all of them. `categoryIds` is the full list;
 * `categoryId` alone (older callers) means a single section. The primary is `categoryId` when it is in the
 * list, otherwise the first of the list.
 */
export function resolveCategories(input: { categoryId?: string | null; categoryIds?: string[] }): { primary: string | null; ids: string[] } {
  const list = input.categoryIds ?? (input.categoryId ? [input.categoryId] : []);
  const ids = [...new Set(list)];
  const primary = input.categoryId && ids.includes(input.categoryId) ? input.categoryId : (ids[0] ?? null);
  return { primary, ids };
}

/** Every section of a news item, the primary one first. */
const categoryIdsOf = (alias: string) =>
  `(SELECT nc.category_id FROM news_category nc WHERE nc.news_id = ${alias}.id AND nc.is_primary) AS category_id,
   COALESCE((SELECT array_agg(nc.category_id ORDER BY nc.is_primary DESC, nc.category_id)
               FROM news_category nc WHERE nc.news_id = ${alias}.id), '{}') AS category_ids`;

/** A public address segment: `<slug>-<id>`, the id being 6 to 8 characters of 0-9a-z after the last hyphen. */
export const SHORT_REF = /^(.+)-([0-9a-z]{6,8})$/;

const conflict = (reason: string, message: string) => new ConflictException({ message, reason });
const unprocessable = (message: string, issues: string[]) => new UnprocessableEntityException({ message, issues });
const fkMessage: Record<string, string> = {
  news_desk_id_fkey: 'Unknown desk', news_category_category_id_fkey: 'Unknown category',
  news_translation_locale_fkey: 'Unknown locale', news_contributor_contributor_id_fkey: 'Unknown contributor',
  revision_media_media_asset_id_fkey: 'Body references an unknown media asset', correction_notice_locale_fkey: 'Unknown locale',
};

/** Turns a foreign-key failure on user-supplied ids into a 400 instead of a 500. */
function asBadRequest(err: unknown): never {
  if (isPgError(err) && err.code === '23503') {
    throw new BadRequestException(fkMessage[err.constraint ?? ''] ?? 'Reference to something that does not exist');
  }
  throw err;
}

@Injectable()
export class NewsService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(AuthorizationService) private readonly authz: AuthorizationService,
    @Inject(TaxonomyService) private readonly taxonomy: TaxonomyService,
  ) {}

  // ---------------------------------------------------------------- queries

  /** What the desk queue shows above the list. One query, no per-row work. */
  /**
   * The WHERE conditions for the desk queue's text, section and "mine" filters, with their parameters numbered from
   * `first`. The text is escaped, so a `%` or `_` typed by a person matches itself.
   */
  private filterSql(f: NewsFilter, subject: string, first: number): { sql: string; params: unknown[] } {
    const params: unknown[] = [];
    const parts: string[] = [];
    const add = (value: unknown) => { params.push(value); return `$${first + params.length - 1}`; };
    if (f.q) {
      const like = `%${f.q.replace(/[\\%_]/g, '\\$&')}%`;
      parts.push(`EXISTS (SELECT 1 FROM news_translation ft
                          WHERE ft.revision_id = (SELECT id FROM news_revision WHERE news_id = s.id ORDER BY revision_no DESC LIMIT 1)
                            AND ft.title ILIKE ${add(like)})`);
    }
    if (f.categoryId) parts.push(`EXISTS (SELECT 1 FROM news_category fc WHERE fc.news_id = s.id AND fc.category_id = ${add(f.categoryId)}::uuid)`);
    if (f.mine) {
      const me = add(subject);
      parts.push(`(EXISTS (SELECT 1 FROM news_revision fr WHERE fr.news_id = s.id AND fr.changed_by = ${me} AND fr.revision_no = (SELECT max(revision_no) FROM news_revision WHERE news_id = s.id))
                  OR EXISTS (SELECT 1 FROM editorial_assignment fa WHERE fa.news_id = s.id AND fa.assignee = ${me} AND fa.status = 'open'))`);
    }
    return { sql: parts.map((p) => `AND ${p}`).join(' '), params };
  }

  /** Numbers for the desk queue. The per-stage counts follow the filters; the four figures above them never do. */
  async counts(filter: NewsFilter = {}, subject = ''): Promise<NewsCounts> {
    const { rows } = await this.pool.query<{ status: string; n: number; stuck: number; week: number }>(
      `SELECT status, count(*)::int AS n,
              count(*) FILTER (WHERE status IN ('EDITOR_REVIEW', 'FACT_CHECK', 'READY') AND updated_at < now() - interval '24 hours')::int AS stuck,
              count(*) FILTER (WHERE published_at >= now() - interval '7 days')::int AS week
         FROM news GROUP BY status`,
    );
    const filtered = this.filterSql(filter, subject, 1);
    const stageRows = filtered.params.length === 0 ? rows : (await this.pool.query<{ status: string; n: number }>(
      `SELECT s.status, count(*)::int AS n FROM news s WHERE true ${filtered.sql} GROUP BY s.status`, filtered.params,
    )).rows;
    const due = await this.pool.query<{ n: number }>(
      `SELECT count(*)::int AS n FROM publishing_schedule
        WHERE status = 'pending' AND (scheduled_for AT TIME ZONE 'Asia/Dhaka')::date = (now() AT TIME ZONE 'Asia/Dhaka')::date`,
    );
    const byStatus = Object.fromEntries(stageRows.map((r) => [r.status, r.n]));
    const inProgress = rows.filter((r) => ['DRAFT', 'EDITOR_REVIEW', 'FACT_CHECK', 'READY', 'SCHEDULED'].includes(r.status)).reduce((t, r) => t + r.n, 0);
    return {
      byStatus, inProgress, dueToday: due.rows[0]!.n,
      stuck: rows.reduce((t, r) => t + r.stuck, 0), publishedThisWeek: rows.reduce((t, r) => t + r.week, 0),
    };
  }

  async list(q: NewsListQuery, subject = ''): Promise<NewsList> {
    let cursorAt: string | null = null;
    let cursorId: string | null = null;
    if (q.cursor) {
      try {
        [cursorAt, cursorId] = JSON.parse(Buffer.from(q.cursor, 'base64url').toString()) as [string, string];
        if (typeof cursorAt !== 'string' || typeof cursorId !== 'string') throw new Error();
      } catch {
        throw new BadRequestException('Invalid cursor');
      }
    }
    const filtered = this.filterSql(q, subject, 6);
    const { rows } = await this.pool
      .query<NewsRow & { titles: Record<string, string>; cursor_at: string; scheduled_for: Date | null }>(
        `SELECT s.*, ${categoryIdsOf('s')}, to_char(s.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') AS cursor_at,
                COALESCE(t.titles, '{}'::jsonb) AS titles,
                (SELECT min(p.scheduled_for) FROM publishing_schedule p WHERE p.news_id = s.id AND p.status = 'pending') AS scheduled_for
           FROM news s
           LEFT JOIN LATERAL (
             SELECT jsonb_object_agg(st.locale, st.title) AS titles
               FROM news_translation st
              WHERE st.revision_id = (SELECT id FROM news_revision WHERE news_id = s.id ORDER BY revision_no DESC LIMIT 1)
           ) t ON true
          WHERE ($1::text IS NULL OR s.status = $1)
            AND ($2::uuid IS NULL OR s.desk_id = $2)
            AND ($3::timestamptz IS NULL OR (s.updated_at, s.id) < ($3::timestamptz, $4::uuid))
            ${filtered.sql}
          ORDER BY s.updated_at DESC, s.id DESC
          LIMIT $5`,
        [q.status ?? null, q.deskId ?? null, cursorAt, cursorId, q.limit + 1, ...filtered.params],
      )
      .catch((e) => {
        if (isPgError(e) && e.code === '22007') throw new BadRequestException('Invalid cursor');
        throw e;
      });
    const page = rows.slice(0, q.limit);
    const last = rows.length > q.limit ? page[page.length - 1] : undefined;
    return {
      items: page.map((r) => ({ ...toNews(r), titles: r.titles, scheduledFor: r.scheduled_for ? r.scheduled_for.toISOString() : null })),
      nextCursor: last ? Buffer.from(JSON.stringify([last.cursor_at, last.id])).toString('base64url') : null,
    };
  }

  /**
   * What is waiting to publish, soonest first, and what failed, newest first. A failure stays listed while it is the
   * item's last schedule and the item is still back at READY, so publishing or scheduling it again clears it.
   */
  async schedules(principal: Principal, newsId?: string): Promise<ScheduleList> {
    const { rows } = await this.pool.query<{
      id: string; news_id: string; status: string; scheduled_for: Date; last_error: string | null; scheduled_by: string | null;
      titles: Record<string, string>; desk_id: string | null;
    }>(
      `SELECT p.id, p.news_id, p.status, p.scheduled_for, p.last_error, u.display_name AS scheduled_by, n.desk_id,
              COALESCE((SELECT jsonb_object_agg(st.locale, st.title) FROM news_translation st
                         WHERE st.revision_id = (SELECT id FROM news_revision WHERE news_id = n.id ORDER BY revision_no DESC LIMIT 1)),
                       '{}'::jsonb) AS titles
         FROM publishing_schedule p
         JOIN news n ON n.id = p.news_id
         LEFT JOIN app_user u ON u.id::text = p.created_by
        WHERE ($1::uuid IS NULL OR p.news_id = $1)
          AND ((p.status = 'pending' AND n.status = 'SCHEDULED')
            OR (p.status = 'failed' AND n.status = 'READY'
                AND NOT EXISTS (SELECT 1 FROM publishing_schedule later WHERE later.news_id = p.news_id AND later.created_at > p.created_at)))
        ORDER BY p.scheduled_for, p.id`,
      [newsId ?? null],
    );
    // Rescheduling and cancelling need the same capability as scheduling, which each desk's policy names.
    const move = findTransition('READY', 'SCHEDULED')!;
    const mayChange = new Map<string | null, boolean>();
    for (const desk of new Set(rows.map((r) => r.desk_id))) {
      mayChange.set(desk, principal.capabilities.includes(capabilityFor(move, await this.policyFor(this.pool, desk))));
    }
    const entry = (r: (typeof rows)[number]): ScheduleEntry => ({
      canChange: r.status === 'pending' && mayChange.get(r.desk_id)!,
      scheduleId: r.id, newsId: r.news_id, scheduledFor: r.scheduled_for.toISOString(), titles: r.titles,
      scheduledBy: r.scheduled_by, failureReason: r.status === 'failed' ? r.last_error : null,
    });
    return {
      upcoming: rows.filter((r) => r.status === 'pending').map(entry),
      failed: rows.filter((r) => r.status === 'failed').reverse().map(entry),
    };
  }

  /** The Read next picks of a news item, in the editor's order, with the title of each pick. */
  async relatedOf(newsId: string, db: Db = this.pool): Promise<Array<{ newsId: string; position: number; title: string | null }>> {
    const { rows } = await db.query<{ related_news_id: string; position: number; title: string | null }>(
      `SELECT rel.related_news_id, rel.position,
              (SELECT st.title FROM news_translation st JOIN news_revision r ON r.id = st.revision_id
                WHERE r.news_id = rel.related_news_id ORDER BY r.revision_no DESC, st.locale LIMIT 1) AS title
         FROM news_related rel WHERE rel.news_id = $1 ORDER BY rel.position`,
      [newsId],
    );
    return rows.map((r) => ({ newsId: r.related_news_id, position: r.position, title: r.title }));
  }

  /** Replaces the picks in one transaction. Every pick must be live; the change is audited with what was added and removed. */
  async setRelated(newsId: string, related: Array<{ newsId: string; position: number }>, actor: Actor) {
    await withTransaction(this.pool, async (db) => {
      const news = await db.query<{ status: string }>('SELECT status FROM news WHERE id = $1 FOR UPDATE', [newsId]);
      if (!news.rows[0]) throw new NotFoundException('News not found');
      if (news.rows[0].status === 'ARCHIVED') throw conflict('news_archived', 'Archived news cannot be edited');
      if (related.some((r) => r.newsId === newsId)) throw new BadRequestException('A news item cannot be related to itself');
      if (related.length > 0) {
        const ids = related.map((r) => r.newsId);
        const live = await db.query(
          `SELECT id FROM news WHERE id = ANY ($1::uuid[]) AND status = ANY ($2) AND published_revision_id IS NOT NULL`, [ids, LIVE_STATUSES]);
        if (live.rowCount !== ids.length) throw new BadRequestException('Some of those news items are not live');
      }
      const before = await db.query<{ related_news_id: string; position: number }>(
        'SELECT related_news_id, position FROM news_related WHERE news_id = $1 ORDER BY position', [newsId]);
      const beforeKey = before.rows.map((r) => `${r.position}:${r.related_news_id}`).join(',');
      const afterKey = [...related].sort((a, b) => a.position - b.position).map((r) => `${r.position}:${r.newsId}`).join(',');
      if (beforeKey === afterKey) return;
      await db.query('DELETE FROM news_related WHERE news_id = $1', [newsId]);
      for (const r of related) {
        await db.query('INSERT INTO news_related (news_id, related_news_id, position) VALUES ($1, $2, $3)', [newsId, r.newsId, r.position]);
      }
      const had = new Set(before.rows.map((r) => r.related_news_id));
      const want = new Set(related.map((r) => r.newsId));
      await this.audit.record(
        { actorType: 'human', actorId: actor.principal.subject, action: 'news.related_update', objectType: 'news', objectId: newsId, newsId,
          requestId: actor.requestId,
          metadata: { added: [...want].filter((i) => !had.has(i)), removed: [...had].filter((i) => !want.has(i)) } },
        db,
      );
    });
    return this.relatedOf(newsId);
  }

  async detail(id: string, principal: Principal, db: Db = this.pool): Promise<NewsDetail> {
    const news = await this.loadNews(db, id);
    const revision = await this.latestRevision(db, id);
    const rates = await loadReadingRates(db);
    const [translations, contributors, media, count, openComments, tags, regions] = await Promise.all([
      db.query(
        `SELECT * FROM news_translation WHERE revision_id = $1 ORDER BY locale`, [revision.id]),
      db.query(
        `SELECT sc.role, sc.position, c.id, c.kind, c.display_name, c.bio
           FROM news_contributor sc JOIN contributor c ON c.id = sc.contributor_id
          WHERE sc.news_id = $1 ORDER BY sc.position, c.display_name`, [id]),
      db.query(
        `SELECT m.id, m.mime_type, m.byte_size, m.width, m.height, m.sha256, m.license, m.attribution,
                m.processing_state, rm.role
           FROM revision_media rm JOIN media_asset m ON m.id = rm.media_asset_id
          WHERE rm.revision_id = $1 ORDER BY rm.position`, [revision.id]),
      db.query<{ n: number }>('SELECT count(*)::int AS n FROM news_revision WHERE news_id = $1', [id]),
      db.query<{ n: number }>(`SELECT count(*)::int AS n FROM editorial_comment WHERE news_id = $1 AND status = 'open' AND parent_id IS NULL`, [id]),
      this.taxonomy.tagsOfNews(id, db),
      this.taxonomy.regionsOfNews(id, db),
    ]);
    return {
      news: toNews(news),
      revision: toRevision(revision),
      editable: revision.submitted_at === null,
      translations: translations.rows.map((t) => ({
        id: t.id, revisionId: t.revision_id, locale: t.locale, title: t.title, dek: t.dek, body: t.body, slug: t.slug,
        seoTitle: t.seo_title, seoDescription: t.seo_description, translationStatus: t.translation_status,
        version: t.version, updatedAt: t.updated_at.toISOString(),
        readingMinutesOverride: t.reading_minutes_override ?? null,
        readingMinutesAuto: readingMinutesFor(t.body, t.locale, rates),
        readingMinutes: effectiveReadingMinutes(readingMinutesFor(t.body, t.locale, rates), t.reading_minutes_override),
      })),
      contributors: contributors.rows.map((c) => ({
        contributor: { id: c.id, kind: c.kind, displayName: c.display_name, bio: c.bio }, role: c.role, position: c.position,
      })),
      media: media.rows.map((m) => ({
        id: m.id, mimeType: m.mime_type, byteSize: Number(m.byte_size), width: m.width, height: m.height, sha256: m.sha256,
        license: m.license, attribution: m.attribution, processingState: m.processing_state, role: m.role,
      })),
      tags,
      regions,
      revisionCount: count.rows[0]!.n,
      openCommentCount: openComments.rows[0]!.n,
      transitions: await this.availableTransitions(db, news, principal),
    };
  }

  private async availableTransitions(db: Db, news: NewsRow, principal: Principal): Promise<AvailableTransition[]> {
    const policy = await this.policyFor(db, news.desk_id);
    return movesFrom(news.status).flatMap((to) => {
      const move = findTransition(news.status, to)!;
      if (move.skipsFactCheck && policy.factCheckRequired) return [];
      const capability = capabilityFor(move, policy);
      return [{
        to, capability, permitted: principal.capabilities.includes(capability),
        reasonRequired: move.reasonRequired === true, needsSchedule: to === 'SCHEDULED',
      }];
    });
  }

  async revisions(id: string) {
    await this.loadNews(this.pool, id);
    const { rows } = await this.pool.query<RevisionRow>(
      'SELECT * FROM news_revision WHERE news_id = $1 ORDER BY revision_no DESC', [id]);
    return rows.map(toRevision);
  }

  /** Newest first: what happened to the news item and its revisions, without request or metadata detail. */
  async timeline(id: string): Promise<TimelineEntry[]> {
    await this.loadNews(this.pool, id);
    const { rows } = await this.pool.query(
      `SELECT * FROM (
         SELECT 'event' AS kind, a.occurred_at AS at, a.actor_id AS actor, a.action, r.revision_no,
                a.previous_state AS "from", a.new_state AS "to", a.reason
           FROM audit_event a LEFT JOIN news_revision r ON r.id = a.revision_id
          WHERE a.news_id = $1 AND a.action <> 'authz.denied'
         UNION ALL
         SELECT 'revision', r.created_at, NULL, 'revision.created', r.revision_no, NULL, NULL, r.change_reason
           FROM news_revision r WHERE r.news_id = $1
       ) t ORDER BY at DESC, revision_no DESC NULLS LAST LIMIT 200`,
      [id],
    );
    return rows.map((r) => ({
      kind: r.kind, at: r.at.toISOString(), actor: r.actor, action: r.action, revisionNo: r.revision_no,
      from: r.from, to: r.to, reason: r.reason,
    }));
  }

  // --------------------------------------------------------------- commands

  async create(input: NewsCreate, actor: Actor): Promise<NewsDetail> {
    // The short id is the creation time in ms; a race with another writer in the same ms hits the unique key, so try again.
    const make = () => withTransaction(this.pool, async (db) => {
      const newsId = randomUUID();
      const slug = input.slug ?? slugify(input.title, `news-${newsId.slice(0, 8)}`);
      const { primary, ids } = resolveCategories(input);
      try {
        await db.query(
          'INSERT INTO news (id, canonical_key, desk_id, format) VALUES ($1, $2, $3, $4)',
          [newsId, `news-${newsId}`, input.deskId ?? null, input.format ?? 'news'],
        );
        await this.writeCategories(db, newsId, ids, primary);
        const rev = await db.query<{ id: string }>(
          `INSERT INTO news_revision (news_id, revision_no, changed_by, change_reason) VALUES ($1, 1, $2, 'created') RETURNING id`,
          [newsId, actor.principal.subject],
        );
        await db.query(
          `INSERT INTO news_translation (revision_id, locale, title, slug, body) VALUES ($1, $2, $3, $4, $5)`,
          [rev.rows[0]!.id, input.locale, input.title, slug, JSON.stringify({ type: 'doc', content: [] })],
        );
      } catch (e) {
        asBadRequest(e);
      }
      await this.audit.record(
        { actorType: 'human', actorId: actor.principal.subject, action: 'news.create', objectType: 'news', objectId: newsId,
          newsId, newState: 'DRAFT', requestId: actor.requestId },
        db,
      );
      return newsId;
    });
    let id: string | undefined;
    for (let attempt = 0; id === undefined; attempt++) {
      try {
        id = await make();
      } catch (e) {
        if (attempt >= 3 || !isPgError(e) || e.code !== '23505' || e.constraint !== 'news_short_id_key') throw e;
      }
    }
    return this.detail(id, actor.principal);
  }

  async saveTranslation(id: string, locale: string, input: TranslationSave, actor: Actor): Promise<NewsDetail> {
    await withTransaction(this.pool, async (db) => {
      const news = await this.lockNews(db, id);
      if (news.status === 'ARCHIVED') throw conflict('news_archived', 'Archived news cannot be edited');
      const revision = await this.latestRevision(db, id);
      if (revision.submitted_at) {
        throw conflict('revision_locked', 'This revision is locked. Create a new revision to edit a published news item.');
      }
      const existing = await db.query<{ version: number }>(
        'SELECT version FROM news_translation WHERE revision_id = $1 AND locale = $2 FOR UPDATE', [revision.id, locale]);
      const current = existing.rows[0]?.version ?? null;
      if (current !== input.expectedVersion) {
        throw conflict('version_conflict', `Someone else changed this translation (current version ${current ?? 'none'})`);
      }
      const values = [input.title, input.dek ?? null, JSON.stringify(input.body), input.slug, input.seoTitle ?? null, input.seoDescription ?? null];
      // Absent: keep the stored override. Present (a number, or null to clear): write it (doc 24 section 4).
      const setOverride = input.readingMinutesOverride !== undefined;
      const overrideParams = setOverride ? [input.readingMinutesOverride ?? null] : [];
      try {
        if (current === null) {
          await db.query(
            `INSERT INTO news_translation (revision_id, locale, title, dek, body, slug, seo_title, seo_description, reading_minutes_override)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
            [revision.id, locale, ...values, input.readingMinutesOverride ?? null],
          );
        } else {
          await db.query(
            `UPDATE news_translation SET title = $3, dek = $4, body = $5, slug = $6, seo_title = $7, seo_description = $8,
                    version = version + 1, updated_at = now()${setOverride ? ', reading_minutes_override = $9' : ''}
              WHERE revision_id = $1 AND locale = $2`,
            [revision.id, locale, ...values, ...overrideParams],
          );
        }
        await this.syncInlineMedia(db, revision.id);
      } catch (e) {
        asBadRequest(e);
      }
      await db.query('UPDATE news_revision SET changed_by = $2, changed_at = now() WHERE id = $1', [revision.id, actor.principal.subject]);
      await db.query('UPDATE news SET updated_at = now() WHERE id = $1', [id]);
    });
    return this.detail(id, actor.principal);
  }

  /**
   * Sets or removes the lead image of the open revision (role `lead`, one per revision). It travels with the
   * revision, so a new revision starts with the old picture and can change it. A submitted revision is locked.
   */
  async setLeadImage(id: string, mediaAssetId: string | null, actor: Actor): Promise<NewsDetail> {
    await withTransaction(this.pool, async (db) => {
      const news = await this.lockNews(db, id);
      if (news.status === 'ARCHIVED') throw conflict('news_archived', 'Archived news cannot be edited');
      const revision = await this.latestRevision(db, id);
      if (revision.submitted_at) {
        throw conflict('revision_locked', 'This revision is locked. Create a new revision to change the picture of a published news item.');
      }
      if (mediaAssetId) {
        const asset = await db.query<{ mime_type: string }>('SELECT mime_type FROM media_asset WHERE id = $1', [mediaAssetId]);
        if (!asset.rows[0]) throw new BadRequestException('That image is not in the media library');
        if (!asset.rows[0].mime_type.startsWith('image/')) throw new BadRequestException('The lead image must be an image');
      }
      await db.query(`DELETE FROM revision_media WHERE revision_id = $1 AND role = 'lead'`, [revision.id]);
      if (mediaAssetId) {
        // The same picture may also be in the body: the lead row is its own role, so both can exist.
        await db.query(`INSERT INTO revision_media (revision_id, media_asset_id, role, position) VALUES ($1, $2, 'lead', 0)`, [revision.id, mediaAssetId]);
      }
      await db.query('UPDATE news_revision SET changed_by = $2, changed_at = now() WHERE id = $1', [revision.id, actor.principal.subject]);
      await db.query('UPDATE news SET updated_at = now() WHERE id = $1', [id]);
      await this.audit.record(
        { actorType: 'human', actorId: actor.principal.subject, action: 'news.lead_image_update', objectType: 'news', objectId: id,
          newsId: id, requestId: actor.requestId, metadata: { mediaAssetId } },
        db,
      );
    });
    return this.detail(id, actor.principal);
  }

  async updateMeta(id: string, input: NewsMeta, actor: Actor): Promise<NewsDetail> {
    await withTransaction(this.pool, async (db) => {
      const news = await this.lockNews(db, id);
      if (news.status === 'ARCHIVED') throw conflict('news_archived', 'Archived news cannot be edited');
      try {
        const sections = 'categoryId' in input || 'categoryIds' in input ? resolveCategories(input) : null;
        if ('deskId' in input) await db.query('UPDATE news SET desk_id = $2 WHERE id = $1', [id, input.deskId ?? null]);
        if (sections) await this.writeCategories(db, id, sections.ids, sections.primary);
        if (input.format) await db.query('UPDATE news SET format = $2 WHERE id = $1', [id, input.format]);
        if (input.contributors) {
          await db.query('DELETE FROM news_contributor WHERE news_id = $1', [id]);
          for (const c of input.contributors) {
            await db.query(
              `INSERT INTO news_contributor (news_id, contributor_id, role, position) VALUES ($1, $2, $3, $4)
               ON CONFLICT DO NOTHING`,
              [id, c.contributorId, c.role, c.position ?? 0],
            );
          }
        }
      } catch (e) {
        asBadRequest(e);
      }
      await db.query('UPDATE news SET updated_at = now() WHERE id = $1', [id]);
      await this.audit.record(
        { actorType: 'human', actorId: actor.principal.subject, action: 'news.meta_update', objectType: 'news', objectId: id,
          newsId: id, requestId: actor.requestId,
          metadata: { changed: Object.keys(input), from: { deskId: news.desk_id, categoryId: news.category_id, format: news.format }, categoryIds: 'categoryIds' in input ? input.categoryIds : undefined } },
        db,
      );
    });
    return this.detail(id, actor.principal);
  }

  /** Opens a new editable revision of a live news. The published revision stays live. */
  async createRevision(id: string, input: RevisionCreate, actor: Actor): Promise<NewsDetail> {
    await withTransaction(this.pool, async (db) => {
      const news = await this.lockNews(db, id);
      const move = recordedTransition(news.status, 'UPDATED');
      if (!move) {
        throw conflict('invalid_state', `Only a published news item can be revised (status is ${news.status})`);
      }
      const latest = await this.latestRevision(db, id);
      await this.copyRevision(db, latest, { changedBy: actor.principal.subject, reason: input.reason, isCorrection: false });
      await db.query('UPDATE news SET status = $2, updated_at = now() WHERE id = $1', [id, move.to]);
      await this.audit.record(
        { actorType: 'human', actorId: actor.principal.subject, action: 'news.revise', objectType: 'news', objectId: id,
          newsId: id, previousState: news.status, newState: move.to, reason: input.reason, requestId: actor.requestId },
        db,
      );
    });
    return this.detail(id, actor.principal);
  }

  async createCorrection(id: string, input: CorrectionCreate, actor: Actor): Promise<NewsDetail> {
    await this.authz.requireAll(actor.principal, ['news.correct'], { requestId: actor.requestId, objectType: 'news', objectId: id });
    await withTransaction(this.pool, async (db) => {
      const news = await this.lockNews(db, id);
      const move = recordedTransition(news.status, 'CORRECTED');
      if (!move) {
        throw conflict('invalid_state', `Only a published news item can be corrected (status is ${news.status})`);
      }
      const latest = await this.latestRevision(db, id);
      const rev = await this.copyRevision(db, latest, { changedBy: actor.principal.subject, reason: input.reason, isCorrection: true });
      try {
        const correction = await db.query<{ id: string }>(
          `INSERT INTO correction (news_id, revision_id, reason, requested_by, approved_by) VALUES ($1, $2, $3, $4, $4) RETURNING id`,
          [id, rev.id, input.reason, actor.principal.subject],
        );
        for (const [locale, notice] of Object.entries(input.notices)) {
          await db.query('INSERT INTO correction_notice (correction_id, locale, notice) VALUES ($1, $2, $3)', [correction.rows[0]!.id, locale, notice]);
        }
      } catch (e) {
        asBadRequest(e);
      }
      await db.query('UPDATE news SET status = $2, updated_at = now() WHERE id = $1', [id, move.to]);
      await this.audit.record(
        { actorType: 'human', actorId: actor.principal.subject, action: 'news.correct', objectType: 'news', objectId: id,
          newsId: id, revisionId: rev.id, previousState: news.status, newState: move.to, reason: input.reason, requestId: actor.requestId },
        db,
      );
    });
    return this.detail(id, actor.principal);
  }

  async transition(id: string, req: TransitionRequest, actor: Actor): Promise<NewsDetail> {
    // Look at the news item first (no lock) so the capability check can run before any write.
    const peek = await this.loadNews(this.pool, id);
    const move = findTransition(peek.status, req.to);
    if (!move) {
      throw conflict('invalid_transition', `Cannot move from ${peek.status} to ${req.to}. Allowed: ${movesFrom(peek.status).join(', ') || 'none'}`);
    }
    const policy = await this.policyFor(this.pool, peek.desk_id);
    if (move.skipsFactCheck && policy.factCheckRequired) {
      throw conflict('fact_check_required', 'This desk requires a fact check before a news item is ready');
    }
    await this.authz.requireAll(actor.principal, [capabilityFor(move, policy)], { requestId: actor.requestId, objectType: 'news', objectId: id });
    if (move.reasonRequired && !req.reason) throw new BadRequestException(`A reason is required to move ${peek.status} to ${req.to}`);

    await withTransaction(this.pool, async (db) => {
      const news = await this.lockNews(db, id);
      if (news.status !== peek.status) throw conflict('stale_state', 'The news item changed while you were working. Reload and try again.');
      const revision = await this.latestRevision(db, id);
      const by = actor.principal.subject;
      const event: { type: string; payload: Record<string, unknown> } | null = await this.applyEffect(db, move.effect, news, revision, req, actor);
      await db.query('UPDATE news SET status = $2, updated_at = now() WHERE id = $1', [id, req.to]);
      await this.audit.record(
        { actorType: 'human', actorId: by, action: 'news.transition', objectType: 'news', objectId: id, newsId: id,
          revisionId: revision.id, previousState: news.status, newState: req.to, reason: req.reason ?? null, requestId: actor.requestId },
        db,
      );
      if (event) {
        await db.query(
          `INSERT INTO outbox_event (aggregate_type, aggregate_id, event_type, payload) VALUES ('news', $1, $2, $3)`,
          [id, event.type, JSON.stringify(event.payload)],
        );
      }
    });
    return this.detail(id, actor.principal);
  }

  /**
   * Moves a waiting schedule to another time in one step, so the item is never left unscheduled in between. The new
   * schedule belongs to the caller, and publishes under their rights.
   */
  async reschedule(id: string, req: RescheduleRequest, actor: Actor): Promise<NewsDetail> {
    const peek = await this.loadNews(this.pool, id);
    const policy = await this.policyFor(this.pool, peek.desk_id);
    const capability = capabilityFor(findTransition('READY', 'SCHEDULED')!, policy);
    await this.authz.requireAll(actor.principal, [capability], { requestId: actor.requestId, objectType: 'news', objectId: id });
    const when = new Date(req.scheduledFor);
    if (when.getTime() <= Date.now()) throw new BadRequestException('scheduledFor must be in the future');

    await withTransaction(this.pool, async (db) => {
      const news = await this.lockNews(db, id);
      const current = await db.query<{ scheduled_for: Date }>(
        `SELECT scheduled_for FROM publishing_schedule WHERE id = $1 AND news_id = $2 AND status = 'pending' FOR UPDATE`,
        [req.scheduleId, id]);
      if (news.status !== 'SCHEDULED' || !current.rows[0]) {
        throw conflict('stale_state', 'The schedule changed while you were working. Reload and try again.');
      }
      const revision = await this.latestRevision(db, id);
      await this.requireReady(db, news, revision, 'publish');
      const by = actor.principal.subject;
      await this.cancelSchedules(db, id, 'rescheduled');
      await this.insertSchedule(db, id, when, req.timeZone, by);
      await db.query('UPDATE news SET updated_at = now() WHERE id = $1', [id]);
      await this.audit.record(
        { actorType: 'human', actorId: by, action: 'news.reschedule', objectType: 'news', objectId: id, newsId: id,
          revisionId: revision.id, previousState: news.status, newState: news.status, requestId: actor.requestId,
          metadata: { from: current.rows[0].scheduled_for.toISOString(), to: when.toISOString() } },
        db,
      );
    });
    return this.detail(id, actor.principal);
  }

  // -------------------------------------------------------- scheduled publish

  /**
   * Called by the worker when a schedule falls due. It publishes under the authority of the human
   * who scheduled it, re-checking every readiness rule now. If the news item can no longer be
   * published it goes back to READY and the schedule is marked failed, so an editor sees it.
   * Repeating the call returns the first outcome.
   */
  async publishScheduled(scheduleId: string, requestId: string): Promise<ScheduledPublishResult> {
    const by = 'system:scheduler';
    return withTransaction(this.pool, async (db) => {
      // Lock the news item before the schedule, the order every manual transition takes, so the two cannot deadlock.
      const owner = await db.query<{ news_id: string }>('SELECT news_id FROM publishing_schedule WHERE id = $1', [scheduleId]);
      if (!owner.rows[0]) throw new NotFoundException('Schedule not found');
      const newsId = owner.rows[0].news_id;
      const news = await this.lockNews(db, newsId);
      const found = await db.query<{ status: string; scheduled_for: Date; last_error: string | null; created_by: string }>(
        'SELECT status, scheduled_for, last_error, created_by FROM publishing_schedule WHERE id = $1 FOR UPDATE', [scheduleId]);
      const schedule = found.rows[0]!;
      if (schedule.status === 'published') return { result: 'already_published', newsId };
      if (schedule.status === 'cancelled') return { result: 'cancelled', newsId };
      if (schedule.status === 'failed') return { result: 'failed', newsId, detail: schedule.last_error ?? undefined };
      if (schedule.scheduled_for.getTime() > Date.now()) return { result: 'not_due', newsId };

      if (news.status !== 'SCHEDULED') {
        await db.query(`UPDATE publishing_schedule SET status = 'cancelled', last_error = $2 WHERE id = $1`, [scheduleId, `news is ${news.status}, not scheduled`]);
        return { result: 'cancelled', newsId, detail: `news is ${news.status}` };
      }
      const revision = await this.latestRevision(db, newsId);
      const move = findTransition('SCHEDULED', 'PUBLISHED')!;
      const policy = await this.policyFor(db, news.desk_id);

      await db.query('SAVEPOINT scheduled_publish');
      try {
        await this.assertScheduleStillAllowed(db, schedule.created_by, capabilityFor(move, policy));
        const event = await this.publish(db, news, revision, by);
        await db.query(`UPDATE publishing_schedule SET status = 'published', executed_at = now(), last_error = NULL WHERE id = $1`, [scheduleId]);
        await db.query('UPDATE news SET status = $2, updated_at = now() WHERE id = $1', [newsId, move.to]);
        await this.audit.record(
          { actorType: 'system', actorId: by, action: 'news.transition', objectType: 'news', objectId: newsId, newsId,
            revisionId: revision.id, previousState: 'SCHEDULED', newState: move.to, reason: 'scheduled publish', requestId,
            metadata: { scheduleId, scheduledBy: schedule.created_by } },
          db,
        );
        await db.query(`INSERT INTO outbox_event (aggregate_type, aggregate_id, event_type, payload) VALUES ('news', $1, $2, $3)`,
          [newsId, event.type, JSON.stringify(event.payload)]);
        return { result: 'published', newsId };
      } catch (err) {
        if (!(err instanceof HttpException)) throw err; // unexpected: roll everything back so the worker retries
        await db.query('ROLLBACK TO SAVEPOINT scheduled_publish');
        const body = err.getResponse();
        const issues = typeof body === 'object' && body !== null && 'issues' in body ? (body as { issues: string[] }).issues : [];
        const reason = [err.message, ...issues].join(' ').slice(0, 500);
        await db.query(`UPDATE publishing_schedule SET status = 'failed', executed_at = now(), last_error = $2 WHERE id = $1`, [scheduleId, reason]);
        const back = findTransition('SCHEDULED', 'READY')!;
        await db.query('UPDATE news SET status = $2, updated_at = now() WHERE id = $1', [newsId, back.to]);
        await this.audit.record(
          { actorType: 'system', actorId: by, action: 'news.transition', objectType: 'news', objectId: newsId, newsId,
            revisionId: revision.id, previousState: 'SCHEDULED', newState: back.to, reason: `scheduled publish failed: ${reason}`, requestId,
            metadata: { scheduleId, scheduledBy: schedule.created_by } },
          db,
        );
        await db.query(`INSERT INTO outbox_event (aggregate_type, aggregate_id, event_type, payload) VALUES ('news', $1, 'news.schedule_failed', $2)`,
          [newsId, JSON.stringify({ newsId, scheduleId, reason })]);
        return { result: 'failed', newsId, detail: reason };
      }
    });
  }

  /**
   * A schedule is published under the rights of the editor who made it, so those rights are checked again now. An
   * account of this backend must still be active and hold the capability. A creator with no account here is an external
   * identity this backend cannot check: that is a known gap (docs/12).
   */
  private async assertScheduleStillAllowed(db: Db, createdBy: string, capability: Capability): Promise<void> {
    if (!UUID.test(createdBy)) return;
    const { rows } = await db.query<{ status: string; holds: boolean }>(
      `SELECT u.status,
              EXISTS (SELECT 1 FROM user_role ur JOIN app_role_capability rc ON rc.role_key = ur.role_key
                       WHERE ur.user_id = u.id AND rc.capability = $2) AS holds
         FROM app_user u
        WHERE u.id = $1::uuid`,
      [createdBy, capability]);
    if (!rows[0]) return;
    if (rows[0].status !== 'active' || !rows[0].holds) {
      throw new HttpException('The editor who scheduled this no longer has the rights to publish it', 403);
    }
  }

  // ------------------------------------------------------------ public read

  /**
   * Only a published translation is ever returned. `ref` is `<slug>-<id>` (the id is the item's short id and
   * decides which item it is) or, for old links, a bare slug. The canonical address is `<slug>-<id>` (ADR-027), so
   * a bare slug, a replaced slug, or a wrong slug with a known id all redirect to the current `<slug>-<id>`.
   * A whole slug is matched before an id: its last word can look like an id.
   */
  async publicNews(locale: string, ref: string): Promise<{ news: PublicNews } | { redirectTo: string }> {
    const live = 'p.published_revision_id IS NOT NULL AND p.status = ANY($3)';
    const bySlug = await this.pool.query<{ news_id: string; is_current: boolean }>(
      `SELECT ss.news_id, ss.is_current FROM news_slug ss JOIN news p ON p.id = ss.news_id
        WHERE ss.locale = $1 AND ss.slug = $2 AND ${live}`,
      [locale, ref, LIVE_STATUSES],
    );
    let newsId: string;
    if (bySlug.rows[0]) {
      // A bare slug is not the canonical address: send it to the current `<slug>-<id>`.
      const row = bySlug.rows[0];
      const current = await this.pool.query<{ slug: string; short_id: string }>(
        `SELECT ss.slug, p.short_id FROM news_slug ss JOIN news p ON p.id = ss.news_id
          WHERE ss.news_id = $1 AND ss.locale = $2 AND ss.is_current`, [row.news_id, locale]);
      if (!current.rows[0]) throw new NotFoundException('Not found');
      return { redirectTo: `${current.rows[0].slug}-${current.rows[0].short_id}` };
    } else {
      const parsed = SHORT_REF.exec(ref);
      if (!parsed) throw new NotFoundException('Not found');
      const byId = await this.pool.query<{ news_id: string; slug: string }>(
        `SELECT p.id AS news_id, ss.slug FROM news p JOIN news_slug ss ON ss.news_id = p.id AND ss.locale = $1 AND ss.is_current
          WHERE p.short_id = $2 AND ${live}`,
        [locale, parsed[2], LIVE_STATUSES],
      );
      const row = byId.rows[0];
      if (!row) throw new NotFoundException('Not found');
      if (row.slug !== parsed[1]) return { redirectTo: `${row.slug}-${parsed[2]}` };
      newsId = row.news_id;
    }
    const row = { news_id: newsId };

    const main = await this.pool.query(
      `SELECT s.id, s.short_id, s.format, s.published_at,
              (SELECT slug FROM news_slug WHERE news_id = s.id AND locale = $2 AND is_current) AS slug, st.title, st.dek, st.body, st.seo_title, st.seo_description, st.updated_at, st.reading_minutes_override,
              sr.revision_no, sr.changed_at, sr.id AS revision_id
         FROM news s
         JOIN news_revision sr ON sr.id = s.published_revision_id
         JOIN news_translation st ON st.revision_id = sr.id AND st.locale = $2
        WHERE s.id = $1`,
      [row.news_id, locale],
    );
    const m = main.rows[0];
    if (!m) throw new NotFoundException('Not found');
    const [contributors, alternates, corrections] = await Promise.all([
      this.pool.query(
        `SELECT sc.role, c.id, c.kind, c.display_name, c.bio, c.image_id, c.social_links FROM news_contributor sc
           JOIN contributor c ON c.id = sc.contributor_id WHERE sc.news_id = $1 ORDER BY sc.position, c.display_name`, [row.news_id]),
      this.pool.query(
        `SELECT st.locale, ss.slug FROM news_translation st
           JOIN news_slug ss ON ss.news_id = $1 AND ss.locale = st.locale AND ss.is_current
          WHERE st.revision_id = $2 AND st.locale <> $3 ORDER BY st.locale`, [row.news_id, m.revision_id, locale]),
      this.pool.query(
        `SELECT c.approved_at, n.notice FROM correction c
           JOIN correction_notice n ON n.correction_id = c.id AND n.locale = $2
           JOIN news_revision r ON r.id = c.revision_id
          WHERE c.news_id = $1 AND r.revision_no <= $3 ORDER BY c.approved_at`, [row.news_id, locale, m.revision_no]),
    ]);
    const media = await this.publicMedia(bodyMediaAssetIds(m.body));
    const lead = await this.pool.query<{ media_asset_id: string }>(
      `SELECT media_asset_id FROM revision_media WHERE revision_id = $1 AND role = 'lead' ORDER BY position LIMIT 1`, [m.revision_id]);
    const leadImage = await this.taxonomy.publicImage(lead.rows[0]?.media_asset_id ?? null);
    const portraits = new Map(await Promise.all(
      [...new Set(contributors.rows.map((c) => c.image_id as string | null).filter((x): x is string => !!x))]
        .map(async (imageId) => [imageId, await this.taxonomy.publicImage(imageId)] as const)));
    const refs = await this.taxonomy.publicRefs(row.news_id, locale);
    const rates = await loadReadingRates(this.pool);
    return {
      news: {
        id: m.id, shortId: m.short_id, format: m.format, locale, slug: m.slug, title: m.title, dek: m.dek, body: m.body, seoTitle: m.seo_title, seoDescription: m.seo_description,
        publishedAt: m.published_at.toISOString(), updatedAt: m.changed_at.toISOString(),
        contributors: contributors.rows.map((c) => ({
          contributor: {
            id: c.id, kind: c.kind, displayName: c.display_name, bio: c.bio,
            image: c.image_id ? (portraits.get(c.image_id) ?? null) : null,
            socialLinks: socialNetworks.flatMap((n) => (c.social_links?.[n] ? [{ network: n, url: c.social_links[n] as string }] : [])),
          }, role: c.role,
        })),
        alternates: alternates.rows.map((a) => ({ locale: a.locale, slug: a.slug })),
        corrections: corrections.rows.map((c) => ({ approvedAt: c.approved_at.toISOString(), notice: c.notice })),
        media,
        leadImage,
        readingMinutes: effectiveReadingMinutes(readingMinutesFor(m.body, locale, rates), m.reading_minutes_override),
        category: refs.category,
        categories: refs.categories,
        regions: refs.regions,
        tags: refs.tags,
      },
    };
  }

  /** The images a published body shows, if their rights still allow the web. Rights are checked on every read. */
  private async publicMedia(ids: string[]): Promise<PublicNews['media']> {
    if (ids.length === 0) return [];
    const { rows } = await this.pool.query(
      `SELECT id, width, height, alt_text, attribution, license FROM media_asset
        WHERE id = ANY ($1::uuid[]) AND processing_state = 'ready' AND 'web' = ANY (permitted_channels)
          AND (rights_expires_at IS NULL OR rights_expires_at > now())`,
      [ids],
    );
    const byId = new Map(rows.map((r) => [r.id as string, r]));
    return ids.flatMap((id) => {
      const r = byId.get(id);
      return r
        ? [{
            id, width: r.width, height: r.height, alt: r.alt_text, attribution: r.attribution, license: r.license,
            urls: { thumb: `/public/media/${id}/thumb`, card: `/public/media/${id}/card`, hero: `/public/media/${id}/hero` },
          }]
        : [];
    });
  }

  // ---------------------------------------------------------------- helpers

  private async applyEffect(
    db: PoolClient, effect: string, news: NewsRow, revision: RevisionRow, req: TransitionRequest, actor: Actor,
  ): Promise<{ type: string; payload: Record<string, unknown> } | null> {
    const by = actor.principal.subject;
    switch (effect) {
      case 'submit': {
        if (revision.submitted_at) throw conflict('revision_locked', 'This revision is already submitted');
        await this.requireReady(db, news, revision, 'review');
        await this.lockRevision(db, revision, by);
        return null;
      }
      case 'send_back':
        await this.copyRevision(db, revision, { changedBy: by, reason: req.reason!, isCorrection: revision.is_correction });
        return null;
      case 'approve':
        await db.query('UPDATE news_revision SET approved_at = now(), approved_by = $2 WHERE id = $1 AND approved_at IS NULL', [revision.id, by]);
        return null;
      case 'schedule': {
        await this.requireReady(db, news, revision, 'publish');
        const when = new Date(req.schedule!.scheduledFor);
        if (when.getTime() <= Date.now()) throw new BadRequestException('scheduledFor must be in the future');
        await this.insertSchedule(db, news.id, when, req.schedule!.timeZone, by);
        return null;
      }
      case 'unschedule':
        await this.cancelSchedules(db, news.id, 'cancelled by editor');
        return null;
      case 'publish':
        return this.publish(db, news, revision, by);
      case 'archive':
        await this.cancelSchedules(db, news.id, 'news archived');
        return { type: 'news.archived', payload: { newsId: news.id } };
      default:
        return null;
    }
  }

  private async publish(db: PoolClient, news: NewsRow, revision: RevisionRow, by: string) {
    const snapshot = await this.requireReady(db, news, revision, 'publish');
    // Updates and corrections skip review: the publisher's capability is the approval.
    if (!revision.submitted_at) await this.lockRevision(db, revision, by);
    await db.query('UPDATE news_revision SET approved_at = COALESCE(approved_at, now()), approved_by = COALESCE(approved_by, $2) WHERE id = $1', [revision.id, by]);

    for (const t of snapshot.translations) {
      const owner = await db.query<{ news_id: string }>('SELECT news_id FROM news_slug WHERE locale = $1 AND slug = $2', [t.locale, t.slug]);
      if (owner.rows[0] && owner.rows[0].news_id !== news.id) {
        throw conflict('slug_conflict', `${t.locale}: the slug "${t.slug}" belongs to another news item`);
      }
      await db.query('UPDATE news_slug SET is_current = false WHERE news_id = $1 AND locale = $2 AND slug <> $3 AND is_current', [news.id, t.locale, t.slug]);
      await db.query(
        `INSERT INTO news_slug (news_id, locale, slug, is_current) VALUES ($1, $2, $3, true)
         ON CONFLICT (locale, slug) DO UPDATE SET is_current = true`,
        [news.id, t.locale, t.slug],
      );
    }
    await db.query(
      `UPDATE news SET published_revision_id = $2, published_at = COALESCE(published_at, now()) WHERE id = $1`,
      [news.id, revision.id],
    );
    await this.cancelSchedules(db, news.id, 'published');
    return {
      type: 'news.published',
      payload: { newsId: news.id, revisionId: revision.id, locales: snapshot.translations.map((t) => ({ locale: t.locale, slug: t.slug })) },
    };
  }

  private async requireReady(db: Db, news: NewsRow, revision: RevisionRow, level: 'review' | 'publish'): Promise<RevisionSnapshot> {
    const snapshot = await this.snapshot(db, news, revision);
    const issues = level === 'review' ? reviewIssues(snapshot) : publishIssues(snapshot);
    if (issues.length > 0) throw unprocessable('The news item is not ready', issues);
    return snapshot;
  }

  private async snapshot(db: Db, news: NewsRow, revision: RevisionRow): Promise<RevisionSnapshot> {
    const [translations, authors, media] = await Promise.all([
      db.query('SELECT locale, title, slug, body, translation_status FROM news_translation WHERE revision_id = $1 ORDER BY locale', [revision.id]),
      db.query<{ n: number }>(`SELECT count(*)::int AS n FROM news_contributor WHERE news_id = $1 AND role = 'author'`, [news.id]),
      db.query(
        `SELECT m.id, m.license, m.attribution, m.processing_state, m.rights_expires_at, m.permitted_channels
           FROM revision_media rm JOIN media_asset m ON m.id = rm.media_asset_id WHERE rm.revision_id = $1`,
        [revision.id]),
    ]);
    return {
      deskId: news.desk_id,
      authorCount: authors.rows[0]!.n,
      translations: translations.rows.map((t) => ({ locale: t.locale, title: t.title, slug: t.slug, body: t.body, translationStatus: t.translation_status })),
      media: media.rows.map((m) => ({
        id: m.id, license: m.license, attribution: m.attribution, processingState: m.processing_state,
        rightsExpiresAt: m.rights_expires_at, permittedChannels: m.permitted_channels,
      })),
    };
  }

  private async lockRevision(db: PoolClient, revision: RevisionRow, by: string) {
    const rows = await db.query('SELECT locale, title, dek, body, slug, seo_title, seo_description FROM news_translation WHERE revision_id = $1 ORDER BY locale', [revision.id]);
    const hash = createHash('sha256').update(JSON.stringify(rows.rows)).digest('hex');
    await db.query('UPDATE news_revision SET submitted_at = now(), submitted_by = $2, content_hash = $3 WHERE id = $1', [revision.id, by, hash]);
  }

  private async insertSchedule(db: PoolClient, newsId: string, when: Date, timeZone: string, by: string) {
    await db.query(
      `INSERT INTO publishing_schedule (news_id, scheduled_for, time_zone, idempotency_key, created_by) VALUES ($1, $2, $3, $4, $5)`,
      [newsId, when.toISOString(), timeZone, `sched:${randomUUID()}`, by],
    );
  }

  private async cancelSchedules(db: PoolClient, newsId: string, why: string) {
    await db.query(`UPDATE publishing_schedule SET status = 'cancelled', last_error = $2 WHERE news_id = $1 AND status = 'pending'`, [newsId, why]);
  }

  /** A new editable revision holding a copy of an earlier one (history is never edited in place). */
  private async copyRevision(db: PoolClient, from: RevisionRow, o: { changedBy: string; reason: string; isCorrection: boolean }): Promise<{ id: string }> {
    const next = await db.query<{ id: string }>(
      `INSERT INTO news_revision (news_id, revision_no, changed_by, change_reason, is_correction, ai_assisted)
       SELECT news_id, max(revision_no) + 1, $2, $3, $4, false FROM news_revision WHERE news_id = $1 GROUP BY news_id
       RETURNING id`,
      [from.news_id, o.changedBy, o.reason, o.isCorrection],
    );
    const id = next.rows[0]!.id;
    await db.query(
      `INSERT INTO news_translation (revision_id, locale, title, dek, body, slug, seo_title, seo_description, translation_status, reading_minutes_override)
       SELECT $2, locale, title, dek, body, slug, seo_title, seo_description, translation_status, reading_minutes_override FROM news_translation WHERE revision_id = $1`,
      [from.id, id],
    );
    await db.query(
      `INSERT INTO revision_media (revision_id, media_asset_id, role, position, caption)
       SELECT $2, media_asset_id, role, position, caption FROM revision_media WHERE revision_id = $1`,
      [from.id, id],
    );
    return { id };
  }

  /** Keeps `revision_media` (inline role) equal to the images the translations actually use. */
  private async syncInlineMedia(db: PoolClient, revisionId: string) {
    const bodies = await db.query<{ body: unknown }>('SELECT body FROM news_translation WHERE revision_id = $1', [revisionId]);
    const ids = [...new Set(bodies.rows.flatMap((r) => bodyMediaAssetIds(r.body)))];
    await db.query(`DELETE FROM revision_media WHERE revision_id = $1 AND role = 'inline'`, [revisionId]);
    for (const [i, mediaId] of ids.entries()) {
      await db.query(`INSERT INTO revision_media (revision_id, media_asset_id, role, position) VALUES ($1, $2, 'inline', $3)`, [revisionId, mediaId, i]);
    }
  }

  private async policyFor(db: Db, deskId: string | null): Promise<WorkflowPolicy> {
    const { rows } = await db.query<{ scope: string; value: unknown }>(
      `SELECT scope, value FROM configuration WHERE key = 'workflow.transition_policy' AND scope = ANY($1::text[])`,
      [deskId ? ['global', `desk:${deskId}`] : ['global']],
    );
    const chosen = rows.find((r) => r.scope === `desk:${deskId}`) ?? rows.find((r) => r.scope === 'global');
    return chosen ? (parseConfigValue('workflow.transition_policy', chosen.value) as WorkflowPolicy) : defaultWorkflowPolicy;
  }

  /** Replaces the sections of a news item. The primary section is always one of them. */
  private async writeCategories(db: PoolClient, newsId: string, ids: string[], primary: string | null): Promise<void> {
    await db.query('DELETE FROM news_category WHERE news_id = $1 AND NOT (category_id = ANY ($2::uuid[]))', [newsId, ids]);
    if (ids.length > 0) {
      await db.query(
        'INSERT INTO news_category (news_id, category_id) SELECT $1, unnest($2::uuid[]) ON CONFLICT DO NOTHING', [newsId, ids]);
    }
    // Two statements: the unique index allows one primary, so the old one is cleared before the new one is set.
    await db.query('UPDATE news_category SET is_primary = false WHERE news_id = $1 AND is_primary', [newsId]);
    if (primary) await db.query('UPDATE news_category SET is_primary = true WHERE news_id = $1 AND category_id = $2', [newsId, primary]);
  }

  private async loadNews(db: Db, id: string): Promise<NewsRow> {
    const { rows } = await db.query<NewsRow>(`SELECT s.*, ${categoryIdsOf('s')} FROM news s WHERE s.id = $1`, [id]);
    if (!rows[0]) throw new NotFoundException('News not found');
    return rows[0];
  }

  private async lockNews(db: PoolClient, id: string): Promise<NewsRow> {
    const { rows } = await db.query<NewsRow>(`SELECT s.*, ${categoryIdsOf('s')} FROM news s WHERE s.id = $1 FOR UPDATE OF s`, [id]);
    if (!rows[0]) throw new NotFoundException('News not found');
    return rows[0];
  }

  private async latestRevision(db: Db, newsId: string): Promise<RevisionRow> {
    const { rows } = await db.query<RevisionRow>('SELECT * FROM news_revision WHERE news_id = $1 ORDER BY revision_no DESC LIMIT 1', [newsId]);
    if (!rows[0]) throw new NotFoundException('News has no revision');
    return rows[0];
  }
}
