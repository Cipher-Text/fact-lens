'use client';

import { useSyncExternalStore } from 'react';
import { setChoice } from '@/lib/theme';

/** What is on screen now: the page script (and `setChoice`) keep the `dark` class on <html> in step with the choice and the system. */
const isDark = () => document.documentElement.classList.contains('dark');

function subscribe(onChange: () => void) {
  const watch = new MutationObserver(onChange);
  watch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => watch.disconnect();
}

/**
 * A moon or sun button: light and dark only. It shows the theme you would switch to (a moon in the light theme, a
 * sun in the dark one) and remembers the choice in this browser. The icons swap with CSS on the `dark` class, so
 * the first paint is right before any script runs.
 */
export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);
  return (
    <button type="button" aria-pressed={dark} aria-label="Dark theme" title={dark ? 'Switch to the light theme' : 'Switch to the dark theme'}
      onClick={() => setChoice(dark ? 'light' : 'dark')}
      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line bg-panel text-muted hover:text-fg">
      <svg aria-hidden viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="dark:hidden">
        <path d="M16 11.5A6.5 6.5 0 018.5 4 6.5 6.5 0 1016 11.5z" />
      </svg>
      <svg aria-hidden viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="hidden dark:block">
        <circle cx="10" cy="10" r="3.5" />
        <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M4.7 15.3l1.4-1.4M13.9 6.1l1.4-1.4" />
      </svg>
    </button>
  );
}
