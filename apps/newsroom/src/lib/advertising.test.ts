import { describe, expect, it } from 'vitest';
import { adState, bookableImages, isoToLocal, localToIso, optionalText, type AdView, type AdvertiserView, type CampaignView } from './advertising';

describe('advertising form helpers (G6)', () => {
  it('offers only ready images cleared for the web, as the API will accept them', () => {
    const image = { processingState: 'ready', permittedChannels: ['web'], width: 970, height: 250, rightsExpiresAt: null, variants: [{ name: 'thumb' }, { name: 'hero' }] };
    const items = [
      { ...image, id: 'a', originalFilename: 'ready-web.jpg' },
      { ...image, id: 'b', originalFilename: 'social-only.jpg', permittedChannels: ['social'] },
      { ...image, id: 'c', originalFilename: null, processingState: 'processing' },
      { ...image, id: 'd', originalFilename: 'lapsed.jpg', rightsExpiresAt: '2000-01-01T00:00:00.000Z' },
      { ...image, id: 'e', originalFilename: null, width: null },
      { ...image, id: 'f', originalFilename: null, variants: [{ name: 'card' }] },
    ];
    expect(bookableImages(items)).toEqual([
      { id: 'a', label: 'ready-web.jpg', size: '970×250' },
      { id: 'e', label: 'Untitled image', size: null },
    ]);
  });

  it('says whether readers can be shown an ad, and why not', () => {
    const now = Date.parse('2027-01-10T00:00:00.000Z');
    const advertiser = { id: 'v', status: 'active' } as AdvertiserView;
    const campaign = { id: 'c', advertiserId: 'v', status: 'active', startAt: null, endAt: null } as CampaignView;
    const ad = { active: true, campaignId: 'c', mediaAssetId: 'm' } as AdView;
    const images = [{ id: 'm', label: 'x', size: null }];
    const state = (over: Partial<CampaignView> = {}) => adState(ad, [{ ...campaign, ...over }], [advertiser], images, now).label;
    expect(state()).toBe('Live');
    expect(state({ startAt: '2027-02-01T00:00:00.000Z' })).toBe('Scheduled');
    expect(state({ endAt: '2027-01-01T00:00:00.000Z' })).toBe('Ended');
    expect(state({ status: 'draft' })).toBe('Off');
    expect(adState({ ...ad, active: false }, [campaign], [advertiser], images, now).label).toBe('Off');
    expect(adState(ad, [campaign], [{ ...advertiser, status: 'archived' }], images, now).why).toBe('Advertiser is archived');
    expect(adState(ad, [campaign], [advertiser], [], now).label).toBe('Blocked');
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
