import type { Feed } from '@fact-lens/contracts';

/** Feeds are quiet for this long at least before the page says so. */
const STALE_AFTER_MS = 60 * 60_000;

/**
 * What an editor should know when the inbox may not be current, or null when all is well. `since`
 * is the last fetch of any active feed, for the page to print.
 */
export type FeedTrouble =
  | { kind: 'off' | 'none' }
  | { kind: 'stale'; since: string | null }
  | { kind: 'failing'; count: number };

export function feedTrouble(fetching: boolean, feeds: Feed[], now = Date.now()): FeedTrouble | null {
  if (!fetching) return { kind: 'off' };
  const active = feeds.filter((f) => f.active);
  if (active.length === 0) return { kind: 'none' };
  const last = active.map((f) => f.lastFetchedAt).filter((at) => at !== null).sort().at(-1) ?? null;
  const patience = Math.max(STALE_AFTER_MS, 3 * 60_000 * Math.min(...active.map((f) => f.pollMinutes)));
  if (!last || now - Date.parse(last) > patience) return { kind: 'stale', since: last };
  const failing = active.filter((f) => f.lastStatus === 'error').length;
  return failing ? { kind: 'failing', count: failing } : null;
}
