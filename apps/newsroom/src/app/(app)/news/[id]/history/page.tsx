import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { newsDetailSchema, timelineEntrySchema } from '@fact-lens/contracts';
import { Empty, Panel } from '@/components/ui';
import { ApiError, api, staffNamer } from '@/lib/current';
import { formatDateTime, pickTitle } from '@/lib/format';
import { describeEntry, historyEntries } from '@/lib/history';

export async function generateMetadata() {
  return { title: 'News item history' };
}

async function load<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 400)) notFound();
    throw err;
  }
}

export default async function NewsHistoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const here = `/news/${id}/history`;
  const [detail, timeline] = await Promise.all([
    load(api(`/news/${id}`, newsDetailSchema, { returnTo: here })),
    load(api(`/news/${id}/timeline`, z.array(timelineEntrySchema), { returnTo: here })),
  ]);
  const entries = historyEntries(timeline);
  const nameOf = await staffNamer(entries.map((e) => e.actor), here);
  const heading = pickTitle(Object.fromEntries(detail.translations.map((t) => [t.locale, t.title])));

  return (
    <div className="max-w-3xl">
      <Link href={`/news/${id}`} className="text-sm underline">← Back to the news item</Link>
      <h1 className="mt-2 text-xl font-semibold leading-snug">History</h1>
      <p className="mb-5 text-sm text-muted" lang={heading?.locale}>{heading?.text ?? 'Untitled'}</p>
      <Panel title="Newest first" id="history-h">
        {entries.length === 0 ? <Empty>Nothing yet.</Empty> : (
          <ol className="divide-y divide-line text-sm">
            {entries.map((e, i) => (
              <li key={`${e.at}-${i}`} className="py-2.5 first:pt-0 last:pb-0">
                <p className="font-medium">{describeEntry(e)}</p>
                <p className="text-muted">{nameOf(e.actor)} · {formatDateTime(e.at)}{e.revisionNo ? ` · revision ${e.revisionNo}` : ''}</p>
                {e.reason ? <p className="mt-1">“{e.reason}”</p> : null}
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}
