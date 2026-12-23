'use client';

import { useId, useRef, useState } from 'react';

export interface TabItem {
  id: string;
  label: string;
  /** A count or short note beside the label, such as the number of open comments. */
  badge?: string | number | null;
  /** True draws the badge as something to look at (open comments), not just a count. */
  attention?: boolean;
  content: React.ReactNode;
}

/**
 * Tabs for a long side column. Every panel stays in the page (hidden, not removed), so what someone typed into a form
 * on another tab is still there when they come back, and the server-rendered content needs no second request.
 * Left and Right move between tabs, Home and End jump to the ends, as in the WAI-ARIA tabs pattern.
 */
export function Tabs({ tabs, label }: { tabs: TabItem[]; label: string }) {
  const base = useId();
  const [active, setActive] = useState(tabs[0]?.id);
  const list = useRef<HTMLDivElement>(null);
  const idOf = (id: string, kind: 'tab' | 'panel') => `${base}-${kind}-${id}`;

  function onKeyDown(e: React.KeyboardEvent) {
    const i = tabs.findIndex((t) => t.id === active);
    const next = e.key === 'ArrowRight' ? (i + 1) % tabs.length : e.key === 'ArrowLeft' ? (i - 1 + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
    if (next < 0) return;
    e.preventDefault();
    const target = tabs[next]!;
    setActive(target.id);
    list.current?.querySelector<HTMLElement>(`[id="${idOf(target.id, 'tab')}"]`)?.focus();
  }

  return (
    <section className="rounded-xl border border-line bg-panel shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <div ref={list} role="tablist" aria-label={label} onKeyDown={onKeyDown} className="flex overflow-x-auto border-b border-line px-1">
        {tabs.map((t) => {
          const selected = t.id === active;
          return (
            <button key={t.id} type="button" role="tab" id={idOf(t.id, 'tab')} aria-selected={selected} aria-controls={idOf(t.id, 'panel')} tabIndex={selected ? 0 : -1}
              onClick={() => setActive(t.id)}
              className={`-mb-px flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-2.5 py-2.5 text-sm font-medium ${selected ? 'border-accent text-accent' : 'border-transparent text-muted hover:text-fg'}`}>
              {t.label}
              {t.badge !== undefined && t.badge !== null && t.badge !== 0 ? (
                <span className={`rounded-full px-1.5 text-xs tabular-nums ${t.attention ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200' : selected ? 'bg-accent/10' : 'bg-line/70'}`}>{t.badge}</span>
              ) : null}
            </button>
          );
        })}
      </div>
      {tabs.map((t) => (
        <div key={t.id} role="tabpanel" id={idOf(t.id, 'panel')} aria-labelledby={idOf(t.id, 'tab')} hidden={t.id !== active} tabIndex={0} className="p-4">
          {t.content}
        </div>
      ))}
    </section>
  );
}
