'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import type { Feed, InboxItem, InboxList } from '@fact-lens/contracts';
import { announce } from '@/lib/announce';
import { bff } from '@/lib/client';
import { relativeTime } from '@/lib/format';
import { buttonClass, Empty, inputClass } from './ui';

/** Search as you type, and one source at a time. Both live in the address, so a view can be shared and reloaded. */
export function InboxFilters({ status, q, feedId, feeds }: { status: InboxItem['status']; q: string; feedId: string; feeds: Feed[] }) {
  const router = useRouter();
  const path = usePathname();
  const [text, setText] = useState(q);
  const timer = useRef<number | undefined>(undefined);
  const go = (nextText: string, nextFeed: string) => {
    window.clearTimeout(timer.current);
    const params = new URLSearchParams({ status });
    if (nextText.trim()) params.set('q', nextText.trim());
    if (nextFeed) params.set('feed', nextFeed);
    router.replace(`${path}?${params}`, { scroll: false });
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return (
    <form role="search" className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); go(text, feedId); }}>
      <input type="search" aria-label="Search the inbox" placeholder="Search headlines and summaries…" value={text} maxLength={200}
        className={`${inputClass} min-w-0 flex-1 basis-48`}
        onChange={(e) => {
          const value = e.target.value;
          setText(value);
          window.clearTimeout(timer.current);
          timer.current = window.setTimeout(() => go(value, feedId), 350);
        }} />
      <select aria-label="Source" value={feedId} className={`${inputClass} w-auto max-w-56`} onChange={(e) => go(text, e.target.value)}>
        <option value="">All sources</option>
        {feeds.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
      </select>
    </form>
  );
}

/**
 * The leads, one line each. A click opens a row for its summary and what can be done with it.
 * Dismissing takes the row away at once and offers to undo.
 */
export function InboxRows({ initial, total, status, q, feedId, canEdit }: {
  initial: InboxItem[]; total: number; status: InboxItem['status']; q: string; feedId: string; canEdit: boolean;
}) {
  const router = useRouter();
  const [items, setItems] = useState(initial);
  const [open, setOpen] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ item: InboxItem; at: number } | null>(null);
  const [pending, start] = useTransition();

  const save = async (item: InboxItem, next: 'new' | 'rejected') => {
    const res = await bff('PUT', `inbox/${item.id}`, { status: next });
    if (!res.ok) announce(`Not saved: ${res.message}`, 'error');
    else router.refresh(); // the counts on the tabs
    return res.ok;
  };

  /** Moves a row out of this list: dismissed from New, or brought back from Dismissed. */
  const move = (item: InboxItem, next: 'new' | 'rejected') => {
    const at = items.findIndex((i) => i.id === item.id);
    setItems((list) => list.filter((i) => i.id !== item.id));
    // Only a new item can be put back as it was: a duplicate would return as new.
    setUndo(next === 'rejected' && item.status === 'new' ? { item, at } : null);
    void save(item, next).then((ok) => {
      if (ok) return;
      setItems((list) => list.toSpliced(at, 0, item));
      setUndo(null);
    });
  };

  const undoDismiss = () => {
    if (!undo) return;
    const { item, at } = undo;
    setUndo(null);
    void save(item, 'new').then((ok) => {
      if (ok) setItems((list) => list.toSpliced(at, 0, item));
    });
  };

  const loadMore = () => start(async () => {
    // Rows that left the list also left this status, so the next page starts where the list ends.
    const params = new URLSearchParams({ status, offset: String(items.length), ...(q ? { q } : {}), ...(feedId ? { feedId } : {}) });
    const res = await bff<InboxList>('GET', `inbox?${params}`);
    if (!res.ok) return announce(`Could not load more: ${res.message}`, 'error');
    setItems((list) => [...list, ...res.data.items.filter((i) => !list.some((have) => have.id === i.id))]);
  });

  return (
    <div className="space-y-3">
      {undo ? (
        <p role="status" className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-panel px-3 py-2 text-sm">
          <span className="min-w-0 flex-1 truncate">Dismissed: {undo.item.title}</span>
          <button type="button" onClick={undoDismiss} className="font-medium underline">Undo</button>
        </p>
      ) : null}
      {items.length === 0 ? (
        <Empty>{q || feedId ? 'Nothing matches.' : status === 'new' ? 'Nothing new.' : 'Nothing here.'}</Empty>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-panel">
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" aria-expanded={open === item.id} onClick={() => setOpen(open === item.id ? null : item.id)}
                className={`flex w-full flex-wrap items-baseline gap-x-3 px-3 py-2 text-left hover:bg-accent/10 ${open === item.id ? 'bg-accent/10' : ''}`}>
                <span className="min-w-0 flex-1 basis-64 text-sm font-medium">{item.title}</span>
                <span className="text-xs text-muted" suppressHydrationWarning>{item.feedName} · {relativeTime(item.publishedAt ?? item.retrievedAt)}</span>
              </button>
              {open === item.id ? (
                <div className="space-y-2 px-3 pb-3">
                  <p className="text-sm text-muted">{item.summary ?? 'The feed gave no summary.'}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    {item.url ? <a href={item.url} target="_blank" rel="noopener noreferrer" className="mr-auto text-sm underline">Open original ↗</a> : <span className="mr-auto" />}
                    {canEdit && (item.status === 'new' || item.status === 'duplicate') ? (
                      <>
                        <Link href={`/news/new?fromInbox=${item.id}`} className={buttonClass('primary')}>Create news item</Link>
                        <button type="button" onClick={() => move(item, 'rejected')} className={buttonClass()}>Dismiss</button>
                      </>
                    ) : null}
                    {canEdit && item.status === 'rejected' ? <button type="button" onClick={() => move(item, 'new')} className={buttonClass()}>Bring back</button> : null}
                    {item.status === 'used' && item.newsId ? <Link href={`/news/${item.newsId}`} className={buttonClass()}>Open the news item</Link> : null}
                  </div>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {items.length < total && !(undo && items.length === 0) ? (
        <div className="text-center">
          <button type="button" disabled={pending} onClick={loadMore} className={buttonClass()}>{pending ? 'Loading…' : 'Load more'}</button>
        </div>
      ) : null}
    </div>
  );
}
