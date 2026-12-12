'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

/** Small outline icons, one per destination. Decorative: the label is always shown beside them. */
const icons: Record<string, string> = {
  '/': 'M3 5h14M3 10h14M3 15h9',
  '/news/new': 'M10 4v12M4 10h12',
  '/inbox': 'M3 6l7 5 7-5M3 6v9h14V6H3z',
  '/polls': 'M5 16V9M10 16V4M15 16v-4',
  '/media': 'M3 4h14v12H3zM3 13l4-4 4 4 2-2 4 4M7 8h.01',
  '/contributors': 'M10 9a3 3 0 100-6 3 3 0 000 6zM4 17c0-3 3-5 6-5s6 2 6 5',
  '/taxonomy': 'M3 3h7l7 7-7 7-7-7V3zM7 7h.01',
  '/analytics': 'M3 16l4-5 3 3 6-8M3 17h14',
  '/calendar': 'M4 5h12v11H4zM4 9h12M8 3v4M12 3v4',
  '/advertising': 'M3 8v4l9 4V4L3 8zM12 8c2 0 3 1 3 2s-1 2-3 2',
  '/accounts': 'M10 3l6 2v5c0 4-3 6-6 7-3-1-6-3-6-7V5l6-2z',
  '/config': 'M4 6h12M4 14h12M8 4v4M12 12v4',
};

function Icon({ href }: { href: string }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
      <path d={icons[href] ?? icons['/']} />
    </svg>
  );
}

export interface NavSection { group: string; items: Array<{ href: string; label: string }> }

/**
 * The sidebar: the logo, then the menu under four headings. From the `lg` width up it is always open; below that it
 * folds behind a Menu button, so twelve entries never crowd a phone screen, and it closes when a link is followed
 * or Escape is pressed.
 */
export function SidebarNav({ sections }: { sections: NavSection[] }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const all = sections.flatMap((s) => s.items);
  // The most specific match wins, so "New news item" does not also light up "Desk queue".
  const current = all.filter((i) => (i.href === '/' ? path === '/' : path === i.href || path.startsWith(`${i.href}/`))).sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      <div className="mb-2 flex items-center justify-between gap-2.5 px-2 lg:mb-5">
        <div className="flex items-center gap-2.5">
          <span aria-hidden className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-sm font-bold text-accent-fg">FL</span>
          <span className="leading-tight">
            <span className="block font-semibold">Fact Lens</span>
            <span className="block text-xs text-muted">Newsroom admin</span>
          </span>
        </div>
        <button type="button" aria-expanded={open} aria-controls="main-menu" onClick={() => setOpen(!open)}
          className="inline-flex items-center gap-2 rounded-lg border border-line bg-panel px-3 py-1.5 text-sm font-medium lg:hidden">
          <svg aria-hidden viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d={open ? 'M5 5l10 10M15 5L5 15' : 'M3 6h14M3 10h14M3 14h14'} />
          </svg>
          Menu
        </button>
      </div>
      <nav id="main-menu" aria-label="Main" className={`${open ? 'block' : 'hidden'} space-y-4 pt-1 lg:block lg:pt-0`}>
        {sections.map((section) => (
          <div key={section.group}>
            <h2 className="mb-1 px-3 text-xs font-semibold uppercase tracking-wide text-muted">{section.group}</h2>
            <ul className="space-y-0.5">
              {section.items.map((item) => {
                const active = item.href === current;
                return (
                  <li key={item.href}>
                    <Link href={item.href} aria-current={active ? 'page' : undefined} onClick={() => setOpen(false)}
                      className={`flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium ${active ? 'bg-accent/10 text-accent' : 'text-muted hover:bg-line/60 hover:text-fg'}`}>
                      <Icon href={item.href} />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
    </div>
  );
}
