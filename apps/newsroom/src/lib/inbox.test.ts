import { describe, expect, it } from 'vitest';
import type { Feed } from '@fact-lens/contracts';
import { feedTrouble } from './inbox';

const now = Date.parse('2026-12-30T12:00:00Z');
const feed = (over: Partial<Feed> = {}): Feed => ({
  id: 'f', name: 'F', url: 'https://example.com/rss', active: true, pollMinutes: 15,
  lastFetchedAt: '2026-12-30T11:50:00Z', lastStatus: 'ok', lastError: null, newCount: 0, ...over,
});

describe('inbox feed warnings', () => {
  it('is quiet when a feed was checked lately', () => {
    expect(feedTrouble(true, [feed()], now)).toBeNull();
    expect(feedTrouble(true, [feed({ pollMinutes: 1440, lastFetchedAt: '2026-12-29T12:00:00Z' })], now)).toBeNull();
  });

  it('says why nothing new may be arriving', () => {
    expect(feedTrouble(false, [feed()], now)).toEqual({ kind: 'off' });
    expect(feedTrouble(true, [feed({ active: false })], now)).toEqual({ kind: 'none' });
    expect(feedTrouble(true, [feed({ lastFetchedAt: '2026-11-26T01:47:00Z' })], now)).toEqual({ kind: 'stale', since: '2026-11-26T01:47:00Z' });
    expect(feedTrouble(true, [feed(), feed({ lastStatus: 'error' })], now)).toEqual({ kind: 'failing', count: 1 });
  });
});
