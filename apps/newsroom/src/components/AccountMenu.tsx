'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * The signed-in person, as one button: name and role on it, and under it Your account and Sign out. It
 * is a disclosure (a button that shows a panel), closed by Escape or a click outside, with focus returned to the button.
 */
export function AccountMenu({ name, roles, capabilities }: { name: string; roles: string; capabilities: string }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', onPointer);
    return () => document.removeEventListener('pointerdown', onPointer);
  }, [open]);

  return (
    <div ref={root} className="relative" onKeyDown={(e) => { if (e.key === 'Escape' && open) { setOpen(false); button.current?.focus(); } }}>
      <button ref={button} type="button" aria-expanded={open} aria-controls="account-panel" onClick={() => setOpen(!open)} title={capabilities || 'No permissions'}
        className="flex items-center gap-2.5 rounded-lg border border-line bg-panel py-1 pl-1.5 pr-3 text-left text-sm">
        <span aria-hidden className="grid h-8 w-8 place-items-center rounded-full bg-accent/10 font-semibold text-accent">{[...name][0]?.toUpperCase() ?? '?'}</span>
        <span className="leading-tight">
          <span className="block font-medium">{name}</span>
          <span className="block text-xs text-muted">{roles || 'no role'}</span>
        </span>
      </button>
      {open ? (
        <div id="account-panel" className="absolute right-0 z-20 mt-2 w-60 space-y-3 rounded-xl border border-line bg-panel p-3 text-sm shadow-lg">
          <a href="/account" className="block rounded-lg px-2 py-1.5 font-medium hover:bg-line/60">Your account</a>
          <form action="/auth/logout" method="post" className="border-t border-line pt-3">
            <button type="submit" className="w-full rounded-lg border border-line bg-panel px-3 py-1.5 font-medium">Sign out</button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
