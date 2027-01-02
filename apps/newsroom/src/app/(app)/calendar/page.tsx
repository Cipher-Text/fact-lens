import Link from 'next/link';
import { scheduleListSchema, type ScheduleEntry } from '@fact-lens/contracts';
import { Badge, Empty, Panel } from '@/components/ui';
import { ScheduleControls } from '@/components/ScheduleControls';
import { byDay, dayLabel, dhakaTime, isOverdue } from '@/lib/calendar';
import { api } from '@/lib/current';
import { formatDateTime, pickTitle } from '@/lib/format';
import { dhakaDay } from '@/lib/performance';

export const metadata = { title: 'Publishing calendar' };
export const dynamic = 'force-dynamic';

function Entry({ entry, when }: { entry: ScheduleEntry; when: React.ReactNode }) {
  const heading = pickTitle(entry.titles);
  return (
    <li className="flex flex-wrap items-baseline gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0">
      <span className="w-14 shrink-0 text-sm font-medium tabular-nums">{when}</span>
      <div className="min-w-0 flex-1 basis-60 space-y-1">
        <Link href={`/news/${entry.newsId}`} className="font-medium underline" lang={heading?.locale}>{heading?.text ?? 'Untitled'}</Link>
        <p className="flex flex-wrap items-center gap-2 text-xs text-muted">
          {Object.keys(entry.titles).map((locale) => <Badge key={locale}>{locale}</Badge>)}
          {entry.scheduledBy ? <span>Scheduled by {entry.scheduledBy}</span> : null}
        </p>
        {entry.failureReason ? <p className="text-sm text-danger">{entry.failureReason}</p> : null}
        {!entry.failureReason ? <ScheduleControls entry={entry} /> : null}
      </div>
    </li>
  );
}

export default async function CalendarPage() {
  const { upcoming, failed } = await api('/news/schedules', scheduleListSchema, { returnTo: '/calendar' });
  const today = dhakaDay();
  return (
    <div className="max-w-3xl space-y-6">
      <header>
        <h1 className="text-xl font-semibold">Publishing calendar</h1>
        <p className="mt-1 text-sm text-muted">What is scheduled to publish, in Dhaka time. Change or cancel a waiting schedule here.</p>
      </header>

      {failed.length > 0 ? (
        <Panel title={`Failed to publish (${failed.length})`} id="failed-h">
          <ul className="divide-y divide-line">
            {failed.map((e) => <Entry key={e.scheduleId} entry={e} when={<span className="text-danger">Failed</span>} />)}
          </ul>
          <p className="mt-3 text-xs text-muted">These are back at Ready. Fix the problem, then publish or schedule again.</p>
        </Panel>
      ) : null}

      {upcoming.length === 0 ? (
        <Panel title="Scheduled" id="none-h">
          <Empty>Nothing is scheduled. To schedule a news item, open it when it is Ready.</Empty>
        </Panel>
      ) : byDay(upcoming).map(({ day, entries }) => (
        <Panel key={day} title={dayLabel(day, today)} id={`day-${day}`}>
          <ul className="divide-y divide-line">
            {entries.map((e) => (
              <Entry key={e.scheduleId} entry={e} when={<>
                <time dateTime={e.scheduledFor} title={formatDateTime(e.scheduledFor)}>{dhakaTime(e.scheduledFor)}</time>
                {isOverdue(e.scheduledFor) ? <span className="block text-xs text-danger">Overdue</span> : null}
              </>} />
            ))}
          </ul>
        </Panel>
      ))}
    </div>
  );
}
