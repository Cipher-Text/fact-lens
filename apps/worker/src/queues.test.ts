import { describe, expect, it } from 'vitest';
import { finishedJobRetention, jobOptions } from './queues';

describe('finished-job retention', () => {
  it('trims completed jobs by age and count and keeps failed ones a week', () => {
    expect(finishedJobRetention.removeOnComplete).toEqual({ age: 3600, count: 1000 });
    expect(finishedJobRetention.removeOnFail).toEqual({ age: 7 * 24 * 3600 });
  });

  it('applies the same retention to jobs added by the outbox dispatcher', () => {
    const opts = jobOptions('feed.fetch', 'job-1');
    expect(opts.removeOnComplete).toEqual(finishedJobRetention.removeOnComplete);
    expect(opts.removeOnFail).toEqual(finishedJobRetention.removeOnFail);
  });
});
