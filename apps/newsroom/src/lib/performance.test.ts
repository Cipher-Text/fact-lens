import { describe, expect, it } from 'vitest';
import { changeText, dhakaDay, isDay, lastDays, previousPeriod } from './performance';

describe('periods', () => {
  it('counts both ends', () => {
    expect(lastDays(7, '2026-03-03')).toEqual({ from: '2026-02-25', to: '2026-03-03' });
  });

  it('puts the earlier period right before, at the same length', () => {
    expect(previousPeriod({ from: '2026-02-25', to: '2026-03-03' })).toEqual({ from: '2026-02-18', to: '2026-02-24' });
  });

  it('takes the Dhaka day of a moment', () => {
    expect(dhakaDay('2026-01-01T19:00:00Z')).toBe('2026-01-02');
  });

  it('accepts only a date', () => {
    expect(isDay('2026-01-31')).toBe(true);
    expect(isDay('yesterday')).toBe(false);
    expect(isDay(undefined)).toBe(false);
  });
});

describe('changeText', () => {
  it('gives a percentage, or the count when there was nothing before', () => {
    expect(changeText(150, 100)).toBe('+50%');
    expect(changeText(50, 100)).toBe('-50%');
    expect(changeText(8, 0)).toBe('+8');
    expect(changeText(0, 0)).toBe('No change');
  });
});
