import { describe, expect, it } from 'vitest';
import { byDay, dayLabel, dhakaTime, isOverdue } from './calendar';

const entry = (scheduledFor: string) => ({ scheduleId: scheduledFor, newsId: 'n', scheduledFor, titles: {}, scheduledBy: null, failureReason: null, canChange: true });

describe('publishing calendar', () => {
  it('groups by the Dhaka day, not the UTC day', () => {
    const groups = byDay([entry('2026-12-26T17:00:00Z'), entry('2026-12-26T19:00:00Z')]);
    expect(groups.map((g) => g.day)).toEqual(['2026-12-26', '2026-12-27']);
    expect(dhakaTime('2026-12-26T19:00:00Z')).toBe('01:00');
  });

  it('names today and tomorrow', () => {
    expect(dayLabel('2026-12-26', '2026-12-26')).toContain('Today');
    expect(dayLabel('2026-12-27', '2026-12-26')).toContain('Tomorrow');
    expect(dayLabel('2026-12-30', '2026-12-26')).not.toMatch(/Today|Tomorrow/);
  });

  it('calls a schedule overdue only after a few minutes', () => {
    const at = '2026-12-26T12:00:00Z';
    expect(isOverdue(at, Date.parse(at) + 60_000)).toBe(false);
    expect(isOverdue(at, Date.parse(at) + 600_000)).toBe(true);
  });
});
