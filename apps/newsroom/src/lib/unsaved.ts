/** What the click guard needs to know about a click, so the decision can be tested without a browser. */
export interface ClickInfo {
  href: string | null;
  target: string | null;
  download: boolean;
  button: number;
  ctrl: boolean; meta: boolean; shift: boolean; alt: boolean;
  defaultPrevented: boolean;
}

/**
 * True when following this click would leave the page inside the app, so unsaved text needs a question first.
 * Clicks that open elsewhere (a new tab, a download, another site, a modifier key) are left alone: the page stays, or
 * the browser's own "leave site?" warning covers a real unload. A link to the same page and a `#section` jump stay too.
 */
export function leavesPage(click: ClickInfo, current: { origin: string; pathname: string; search: string }): boolean {
  if (click.defaultPrevented || click.button !== 0 || click.ctrl || click.meta || click.shift || click.alt) return false;
  if (!click.href || click.download || (click.target && click.target !== '_self')) return false;
  let to: URL;
  try { to = new URL(click.href, `${current.origin}${current.pathname}${current.search}`); } catch { return false; }
  if (to.origin !== current.origin) return false;
  return to.pathname !== current.pathname || to.search !== current.search;
}
