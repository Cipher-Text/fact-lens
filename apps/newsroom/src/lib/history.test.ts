import type { TimelineEntry } from '@fact-lens/contracts';
import { describe, expect, it } from 'vitest';
import { describeEntry, editorNote, historyEntries } from './history';

const entry = (over: Partial<TimelineEntry>): TimelineEntry => ({
  kind: 'event', at: '2026-01-01T00:00:00.000Z', actor: null, action: 'news.transition', revisionNo: 1, from: null, to: null, reason: null, ...over,
});

describe('describeEntry', () => {
  it('uses plain words, also for an action it does not know', () => {
    expect(describeEntry(entry({ action: 'news.related_update' }))).toBe('Changed related news');
    expect(describeEntry(entry({ action: 'news.reschedule' }))).toBe('Changed the publishing time');
    expect(describeEntry(entry({ from: 'DRAFT', to: 'EDITOR_REVIEW' }))).toBe('Moved draft → editor review');
    expect(describeEntry(entry({ action: 'poll.open_now' }))).toBe('Poll open now');
  });
});

describe('historyEntries', () => {
  it('lists an opened revision once and keeps one that has no event', () => {
    const list = historyEntries([
      entry({ action: 'revision.created', kind: 'revision', at: '2026-02-01T00:00:00.000Z', revisionNo: 2, reason: 'fix' }),
      entry({ action: 'news.revise', at: '2026-02-01T00:00:00.000Z', revisionNo: null, reason: 'fix' }),
      entry({ action: 'revision.created', kind: 'revision', revisionNo: 1, reason: 'imported' }),
    ]);
    expect(list.map((e) => `${e.action}:${e.revisionNo}`)).toEqual(['news.revise:2', 'revision.created:1']);
  });

  it('hides the placeholder reason of a first revision', () => {
    expect(historyEntries([entry({ action: 'news.create', reason: 'created' })])[0]!.reason).toBeNull();
  });
});

describe('editorNote', () => {
  const second = { revisionNo: 2, changeReason: 'Update the figures' };

  it('shows what was asked for when a news item was sent back', () => {
    expect(editorNote('DRAFT', second, [entry({ to: 'DRAFT', reason: 'Add a source' })])).toEqual({ label: 'Sent back for changes', text: 'Add a source' });
  });

  it('otherwise says why a later revision was opened, and nothing for a first one', () => {
    expect(editorNote('UPDATED', second, [])?.text).toBe('Update the figures');
    expect(editorNote('DRAFT', { revisionNo: 1, changeReason: 'created' }, [])).toBeNull();
  });
});
