'use client';

import { useRef } from 'react';
import Link from 'next/link';
import { buttonClass, inputClass } from '@/components/ui';

/**
 * The desk queue's filters: headline text, section, and "mine". It is a plain GET form, so the address holds the
 * filters (a link can be shared or bookmarked, Back works) and the server renders the result. The section and "mine"
 * apply as soon as they change; the text applies on Enter or the Search button.
 */
export function DeskFilters({ q, categoryId, mine, status, sections }: {
  q: string; categoryId: string; mine: boolean; status: string; sections: Array<{ id: string; name: string }>;
}) {
  const form = useRef<HTMLFormElement>(null);
  const active = Boolean(q || categoryId || mine);
  return (
    <form ref={form} method="get" role="search" aria-label="Filter news items" className="flex flex-wrap items-end gap-3 border-b border-line p-3">
      {status ? <input type="hidden" name="status" value={status} /> : null}
      <label className="block min-w-[12rem] flex-1 text-sm">
        <span className="mb-1 block font-medium">Search headlines</span>
        <input type="search" name="q" defaultValue={q} maxLength={100} placeholder="Any language" className={inputClass} />
      </label>
      <label className="block min-w-[10rem] text-sm">
        <span className="mb-1 block font-medium">Section</span>
        <select name="categoryId" defaultValue={categoryId} onChange={() => form.current?.requestSubmit()} className={inputClass}>
          <option value="">All sections</option>
          {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </label>
      <label className="flex items-center gap-2 pb-2 text-sm">
        <input type="checkbox" name="mine" value="1" defaultChecked={mine} onChange={() => form.current?.requestSubmit()} />
        <span title="Items you last changed or have an open assignment on">Mine only</span>
      </label>
      <div className="flex gap-2 pb-px">
        <button type="submit" className={buttonClass('primary')}>Search</button>
        {active ? <Link href={status ? `/?status=${status}` : '/'} className={buttonClass()}>Clear</Link> : null}
      </div>
    </form>
  );
}
