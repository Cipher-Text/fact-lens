import Link from 'next/link';
import { z } from 'zod';
import { feedSchema, inboxListSchema, inboxStatuses } from '@fact-lens/contracts';
import { InboxFilters, InboxRows } from '@/components/InboxList';
import { AccessProblem, buttonClass } from '@/components/ui';
import { formatDateTime } from '@/lib/format';
import { feedTrouble, type FeedTrouble } from '@/lib/inbox';
import { ApiError, api, getPrincipal, isMfaRequired } from '@/lib/current';
import { can } from '@/lib/nav';

export const metadata = { title: 'Source inbox' };

const tabs = [
  { status: 'new', label: 'New' },
  { status: 'used', label: 'Used' },
  { status: 'rejected', label: 'Dismissed' },
  { status: 'duplicate', label: 'Duplicates' },
] as const;

function warning(trouble: FeedTrouble) {
  switch (trouble.kind) {
    case 'off': return 'RSS fetching is off, so nothing new arrives. An administrator turns it on in Configuration.';
    case 'none': return 'No feed is active, so nothing new arrives.';
    case 'stale': return trouble.since ? `No feed has been checked since ${formatDateTime(trouble.since)}.` : 'No feed has been checked yet.';
    case 'failing': return `${trouble.count} ${trouble.count === 1 ? 'feed is' : 'feeds are'} failing.`;
  }
}

export default async function SourceInbox({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; feed?: string }> }) {
  const asked = await searchParams;
  const status = inboxStatuses.find((s) => s === asked.status) ?? 'new';
  const q = (asked.q ?? '').trim().slice(0, 200);
  const feedId = z.string().uuid().safeParse(asked.feed).data ?? '';
  const principal = await getPrincipal();
  const query = new URLSearchParams({ status, ...(q ? { q } : {}), ...(feedId ? { feedId } : {}) });
  let data;
  try {
    data = await Promise.all([
      api(`/inbox?${query}`, inboxListSchema, { returnTo: '/inbox' }),
      api('/feeds', z.array(feedSchema), { returnTo: '/inbox' }),
    ]);
  } catch (err) {
    if (err instanceof ApiError && err.status === 403) return <AccessProblem mfaRequired={isMfaRequired(err)} />;
    throw err;
  }
  const [inbox, feeds] = data;
  const trouble = feedTrouble(inbox.fetching, feeds);
  return (
    <div className="max-w-4xl space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Source inbox</h1>
        <Link href="/inbox/feeds" className={buttonClass()}>Manage feeds</Link>
      </header>
      {trouble ? (
        <p role="status" className="rounded-lg border border-danger px-3 py-2 text-sm">
          {warning(trouble)} <Link href={trouble.kind === 'off' ? '/config' : '/inbox/feeds'} className="underline">{trouble.kind === 'off' ? 'Open Configuration' : 'See the feeds'}</Link>
        </p>
      ) : null}
      <nav aria-label="Inbox status" className="flex flex-wrap gap-2">
        {tabs.filter((t) => t.status !== 'duplicate' || status === 'duplicate' || inbox.counts.duplicate > 0).map((t) => (
          <Link key={t.status} href={`/inbox?status=${t.status}`} aria-current={t.status === status ? 'page' : undefined}
            className={`rounded-lg border px-3 py-1.5 text-sm ${t.status === status ? 'border-accent bg-accent text-accent-fg' : 'border-line bg-panel'}`}>
            {t.label} <span className="tabular-nums opacity-80">{inbox.counts[t.status]}</span>
          </Link>
        ))}
      </nav>
      <InboxFilters key={status} status={status} q={q} feedId={feedId} feeds={feeds} />
      <InboxRows key={`${status}|${q}|${feedId}`} initial={inbox.items} total={inbox.total} status={status} q={q} feedId={feedId} canEdit={can(principal, 'news.edit')} />
    </div>
  );
}
