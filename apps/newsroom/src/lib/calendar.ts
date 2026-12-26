import type { ScheduleEntry } from '@fact-lens/contracts';
import { addDays, dhakaDay } from './performance';

/** A schedule this far past its time should already have run: the publisher is probably not working. */
const OVERDUE_AFTER_MS = 5 * 60_000;

export const isOverdue = (scheduledFor: string, now = Date.now()) => now - Date.parse(scheduledFor) > OVERDUE_AFTER_MS;

const dayName = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const timeOfDay = new Intl.DateTimeFormat('en-GB', { timeStyle: 'short', timeZone: 'Asia/Dhaka' });

export const dhakaTime = (iso: string) => timeOfDay.format(new Date(iso));

export function dayLabel(day: string, today: string): string {
  const name = dayName.format(new Date(`${day}T00:00:00Z`));
  if (day === today) return `Today, ${name}`;
  return day === addDays(today, 1) ? `Tomorrow, ${name}` : name;
}

/** Entries grouped by their Dhaka day. They arrive soonest first, and stay so. */
export function byDay(entries: ScheduleEntry[]): Array<{ day: string; entries: ScheduleEntry[] }> {
  const days = new Map<string, ScheduleEntry[]>();
  for (const e of entries) {
    const day = dhakaDay(e.scheduledFor);
    days.set(day, [...(days.get(day) ?? []), e]);
  }
  return [...days].map(([day, list]) => ({ day, entries: list }));
}
