'use client';

export type ToastKind = 'ok' | 'error';

const ROOT = 'toasts';
const SHOW_MS = { ok: 3000, error: 8000 } as const;

/** The stack and its two live regions, made once. Successes are polite; errors are an alert, so they interrupt. */
function region(kind: ToastKind): HTMLElement {
  let root = document.getElementById(ROOT);
  if (!root) {
    root = document.createElement('div');
    root.id = ROOT;
    root.className = 'pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4';
    document.body.appendChild(root);
  }
  const id = `${ROOT}-${kind}`;
  let el = document.getElementById(id);
  if (!el) {
    el = document.createElement('div');
    el.id = id;
    el.className = 'flex flex-col items-center gap-2';
    el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
    el.setAttribute('aria-live', kind === 'error' ? 'assertive' : 'polite');
    root.appendChild(el);
  }
  return el;
}

/**
 * Tells the person what just happened, in a message that stays a few seconds (longer for a failure) and can be
 * dismissed by clicking it. A change that only refreshes the page still says it worked, screen readers hear it, and
 * a failure is not lost below the fold of a long page. At most three are kept; the oldest goes first. Not React
 * state, so any handler can call it.
 */
export function announce(message: string, kind: ToastKind = 'ok'): void {
  if (typeof document === 'undefined') return;
  const list = region(kind);
  while (list.children.length >= 3) list.firstElementChild?.remove();
  const toast = document.createElement('button');
  toast.type = 'button';
  toast.title = 'Dismiss';
  toast.textContent = message;
  toast.className = `pointer-events-auto max-w-md rounded-lg border px-3 py-2 text-left text-sm shadow-lg ${kind === 'error' ? 'border-danger bg-panel text-danger' : 'border-line bg-panel text-fg'}`;
  const remove = () => toast.remove();
  toast.addEventListener('click', remove);
  list.appendChild(toast);
  window.setTimeout(remove, SHOW_MS[kind]);
}
