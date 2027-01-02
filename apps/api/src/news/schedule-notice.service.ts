import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { ScheduleNoticeResult } from '@fact-lens/contracts';
import type { Pool } from 'pg';
import { PG_POOL } from '../db/pool';
import { MAILER, type Mailer } from '../mail/mailer';

export const SCHEDULE_NOTICE_OPTIONS = Symbol('SCHEDULE_NOTICE_OPTIONS');
export interface ScheduleNoticeOptions {
  /** Where the link in the message points. Without it the message carries no link. */
  newsroomUrl: string | null;
}

/** Tells the person who scheduled a news item that it did not publish. */
@Injectable()
export class ScheduleNoticeService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(MAILER) private readonly mailer: Mailer | null,
    @Inject(SCHEDULE_NOTICE_OPTIONS) private readonly options: ScheduleNoticeOptions,
  ) {}

  /** Safe to call again: the email service drops a second message with the same key. */
  async notifyFailure(scheduleId: string): Promise<ScheduleNoticeResult> {
    const { rows } = await this.pool.query<{ news_id: string; status: string; last_error: string | null; email: string | null; title: string | null }>(
      `SELECT p.news_id, p.status, p.last_error, u.email,
              (SELECT st.title FROM news_translation st JOIN news_revision r ON r.id = st.revision_id
                WHERE r.news_id = p.news_id ORDER BY r.revision_no DESC, st.locale LIMIT 1) AS title
         FROM publishing_schedule p
         LEFT JOIN app_user u ON u.id::text = p.created_by AND u.status = 'active'
        WHERE p.id = $1`,
      [scheduleId],
    );
    const schedule = rows[0];
    if (!schedule) throw new NotFoundException('Schedule not found');
    if (schedule.status !== 'failed') return { result: 'not_failed' };
    if (!schedule.email) return { result: 'no_recipient' };
    if (!this.mailer) return { result: 'mail_off' };

    const title = schedule.title ?? 'Untitled';
    const base = this.options.newsroomUrl?.replace(/\/+$/, '');
    await this.mailer.send({
      to: schedule.email,
      subject: `Scheduled publish failed: ${title}`,
      text: [
        `"${title}" was scheduled to publish and did not.`,
        `Reason: ${schedule.last_error ?? 'not recorded'}`,
        'It is back at Ready. Fix the problem, then publish or schedule it again.',
        ...(base ? [`${base}/news/${schedule.news_id}`] : []),
      ].join('\n\n'),
      idempotencyKey: `schedule-failed:${scheduleId}`,
    });
    return { result: 'sent' };
  }
}
