'use client';

import { useEffect, useRef } from 'react';

/**
 * A page header that stays in view on wide screens. It publishes its height as `--sticky-header-height`, so anything
 * else that sticks (the editor's toolbar) stops below it. The height changes with the title and the note under it.
 */
export function StickyHeader({ className = '', children }: { className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const header = ref.current;
    if (!header) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => root.style.setProperty('--sticky-header-height', `${header.offsetHeight}px`));
    observer.observe(header);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--sticky-header-height');
    };
  }, []);
  return <header ref={ref} className={`lg:sticky lg:top-0 lg:z-20 ${className}`}>{children}</header>;
}
