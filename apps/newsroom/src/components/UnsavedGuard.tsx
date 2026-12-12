'use client';

import { createContext, useContext, useEffect, useId, useState } from 'react';
import { useRouter } from 'next/navigation';
import { leavesPage } from '@/lib/unsaved';
import { useConfirm } from './Confirm';

interface Dirty { ids: Set<string>; set: (id: string, dirty: boolean) => void }
const Registry = createContext<Dirty | null>(null);

/**
 * Asks before a click on a link throws away unsaved text. The browser's own warning (beforeunload) covers closing the
 * tab or typing another address, but a link inside the app never unloads the page, so without this a stray click on
 * "Desk queue" loses a long article. Forms that hold unsaved work report it with `useUnsaved(dirty)`.
 */
export function UnsavedGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const confirm = useConfirm();
  const [registry] = useState<Dirty>(() => {
    const ids = new Set<string>();
    return { ids, set: (id, isDirty) => { if (isDirty) ids.add(id); else ids.delete(id); } };
  });

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (registry.ids.size === 0) return;
      const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      const info = {
        href: link?.getAttribute('href') ?? null, target: link?.getAttribute('target') ?? null, download: link?.hasAttribute('download') ?? false,
        button: e.button, ctrl: e.ctrlKey, meta: e.metaKey, shift: e.shiftKey, alt: e.altKey, defaultPrevented: e.defaultPrevented,
      };
      if (!leavesPage(info, window.location)) return;
      // Capture phase, before the link's own handler: stop it, ask, and follow the link only on a yes.
      e.preventDefault();
      e.stopImmediatePropagation();
      const href = info.href!;
      void confirm({ title: 'Leave without saving?', message: 'You have changes that are not saved. If you leave, they are lost.', confirmLabel: 'Leave and lose changes', danger: true })
        .then((yes) => { if (yes) { registry.ids.clear(); router.push(href); } });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [confirm, router, registry]);

  return <Registry.Provider value={registry}>{children}</Registry.Provider>;
}

/** Report whether this form has unsaved changes. Cleared when the form goes away. */
export function useUnsaved(isDirty: boolean) {
  const registry = useContext(Registry);
  const id = useId();
  useEffect(() => {
    registry?.set(id, isDirty);
    return () => registry?.set(id, false);
  }, [registry, id, isDirty]);
}
