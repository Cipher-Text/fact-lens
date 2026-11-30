import { describe, expect, it } from 'vitest';
import { bookableImages, isoToLocal, localToIso, optionalText } from './advertising';

describe('advertising form helpers (G6)', () => {
  it('offers only ready images cleared for the web, as the API will accept them', () => {
    const items = [
      { id: 'a', originalFilename: 'ready-web.jpg', processingState: 'ready', permittedChannels: ['web'] },
      { id: 'b', originalFilename: 'social-only.jpg', processingState: 'ready', permittedChannels: ['social'] },
      { id: 'c', originalFilename: null, processingState: 'processing', permittedChannels: ['web'] },
    ];
    expect(bookableImages(items)).toEqual([{ id: 'a', label: 'ready-web.jpg' }]);
  });

  it('turns a datetime-local value into an ISO instant, and an empty one into null', () => {
    expect(localToIso('')).toBeNull();
    expect(localToIso(null)).toBeNull();
    expect(localToIso('2027-01-10T09:30')).toBe(new Date('2027-01-10T09:30').toISOString());
  });

  it('round-trips a datetime-local value through ISO, and leaves an empty one empty', () => {
    expect(isoToLocal(null)).toBe('');
    const local = '2027-03-05T14:45';
    expect(isoToLocal(localToIso(local))).toBe(local);
  });

  it('keeps optional text as null when it is blank', () => {
    expect(optionalText('  ')).toBeNull();
    expect(optionalText(' Dhaka ')).toBe('Dhaka');
  });
});
