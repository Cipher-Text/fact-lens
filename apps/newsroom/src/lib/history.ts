import type { NewsStatus, TimelineEntry } from '@fact-lens/contracts';

const words = (s: string) => s.replace(/[._]/g, ' ').toLowerCase();
const statusWords = (s: string | null) => (s ? words(s) : '—');

const labels: Record<string, string> = {
  'revision.created': 'Opened a revision',
  'news.create': 'Created the news item',
  'news.revise': 'Opened a new revision of a published news item',
  'news.correct': 'Recorded a correction',
  'news.meta_update': 'Changed desk, section or credits',
  'news.lead_image_update': 'Changed the lead image',
  'news.related_update': 'Changed related news',
  'news.tags_update': 'Changed tags',
  'news.regions_update': 'Changed regions',
  'news.reschedule': 'Changed the publishing time',
  'news.source_attach': 'Attached a source',
  'news.source_update': 'Updated a source link',
  'news.source_detach': 'Removed a source',
  'assignment.create': 'Created an assignment',
  'assignment.complete': 'Completed an assignment',
  'assignment.cancel': 'Cancelled an assignment',
};

export function describeEntry(e: Pick<TimelineEntry, 'action' | 'from' | 'to'>): string {
  if (e.action === 'news.transition') return `Moved ${statusWords(e.from)} → ${statusWords(e.to)}`;
  const known = labels[e.action];
  if (known) return known;
  const plain = words(e.action);
  return plain.charAt(0).toUpperCase() + plain.slice(1);
}

const opensRevision = new Set(['news.create', 'news.revise', 'news.correct']);
const sameMoment = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) < 2000;

/**
 * The timeline lists a new revision twice when a person opened it: the revision itself and the audit event for the
 * action. The event names who did it, so it is the one kept, with the revision's number: the event may not carry
 * one, so the two are matched by time. A revision with no such event (imported news) stays.
 */
export function historyEntries(timeline: TimelineEntry[]): TimelineEntry[] {
  const merged = new Set<TimelineEntry>();
  const numbers = new Map<TimelineEntry, number | null>();
  for (const revision of timeline.filter((e) => e.action === 'revision.created')) {
    const event = timeline.find((e) => opensRevision.has(e.action) && !numbers.has(e) && sameMoment(e.at, revision.at));
    if (!event) continue;
    merged.add(revision);
    numbers.set(event, revision.revisionNo);
  }
  return timeline
    .filter((e) => !merged.has(e))
    .map((e) => ({
      ...e,
      revisionNo: numbers.get(e) ?? e.revisionNo,
      // "created" is the placeholder reason of a first revision, not something a person wrote.
      reason: e.reason === 'created' ? null : e.reason,
    }));
}

/** The one piece of history an editor needs while writing: what was asked for, or why this revision is open. */
export function editorNote(
  status: NewsStatus,
  revision: { revisionNo: number; changeReason: string | null },
  timeline: TimelineEntry[],
): { label: string; text: string } | null {
  // The timeline is newest first, so this is the move that led to the current status.
  const lastMove = timeline.find((e) => e.action === 'news.transition');
  if (status === 'DRAFT' && lastMove?.to === 'DRAFT' && lastMove.reason) return { label: 'Sent back for changes', text: lastMove.reason };
  if (revision.revisionNo > 1 && revision.changeReason) return { label: 'Why this revision was opened', text: revision.changeReason };
  return null;
}
