/** The date arithmetic of the performance page. Days are Dhaka days written YYYY-MM-DD, and periods include both ends. */

const DAY_MS = 24 * 3600 * 1000;
const DHAKA_MS = 6 * 3600 * 1000;

export type Period = { from: string; to: string };

export const periodPresets = [7, 30, 90] as const;

export const isDay = (s: string | undefined): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));
export const addDays = (day: string, days: number) => new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
export const dhakaDay = (at: number | string = Date.now()) => new Date(new Date(at).getTime() + DHAKA_MS).toISOString().slice(0, 10);

export const lastDays = (days: number, today: string): Period => ({ from: addDays(today, 1 - days), to: today });

/** The period of the same length that ends the day before this one starts. */
export function previousPeriod({ from, to }: Period): Period {
  const length = Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS) + 1;
  return { from: addDays(from, -length), to: addDays(from, -1) };
}

/** How the views moved from the earlier period, in words an editor can read at a glance. */
export function changeText(now: number, before: number): string {
  if (now === before) return 'No change';
  if (before === 0) return `+${now}`;
  const percent = Math.round(((now - before) / before) * 100);
  return `${percent > 0 ? '+' : ''}${percent}%`;
}
