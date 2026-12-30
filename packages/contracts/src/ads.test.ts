import { describe, expect, it } from 'vitest';
import { adCampaignInputSchema, adInputSchema, adPlacementInputSchema, adSelectionSchema, configValueSchema, isEditableConfigKey, redirectTtlMinutesSchema } from './index';

const id = '0b6c9a52-6f0c-4f3e-9a0c-7d1a2f6d5e11';
const media = '7d1a2f6d-5e11-4f3e-9a0c-0b6c9a526f0c';
const base = {
  campaignId: id, placementId: id, title: 'Spring offer', format: 'image', mediaAssetId: media, targetUrl: 'https://shop.example/offer',
  openInNewTab: true, priority: 0, weight: 1, deviceTarget: 'all', locale: null, categoryIds: [], active: true, reason: 'new booking',
};

describe('advertising contracts (G1)', () => {
  it('accepts an image ad and refuses an HTML creative at launch', () => {
    expect(adInputSchema.safeParse(base).success).toBe(true);
    expect(adInputSchema.safeParse({ ...base, format: 'html', mediaAssetId: undefined, html: '<b>x</b>' }).success).toBe(false);
  });

  it('refuses an ad without an image and a target that is not https or http', () => {
    expect(adInputSchema.safeParse({ ...base, mediaAssetId: undefined }).success).toBe(false);
    expect(adInputSchema.safeParse({ ...base, targetUrl: 'javascript:alert(1)' }).success).toBe(false);
  });

  it('refuses a campaign that ends before it starts', () => {
    const input = { advertiserId: id, name: 'Q1', status: 'draft', startAt: '2027-01-10T00:00:00Z', endAt: '2027-01-01T00:00:00Z', budget: null, reason: 'bad dates' };
    expect(adCampaignInputSchema.safeParse(input).success).toBe(false);
    expect(adCampaignInputSchema.safeParse({ ...input, endAt: '2027-02-01T00:00:00Z' }).success).toBe(true);
  });

  it('requires a reason on every placement change and only image formats', () => {
    expect(adPlacementInputSchema.safeParse({ name: 'Top', description: null, allowedFormats: ['image'] }).success).toBe(false);
    expect(adPlacementInputSchema.safeParse({ name: 'Top', description: null, allowedFormats: ['html'], reason: 'why' }).success).toBe(false);
    expect(adPlacementInputSchema.safeParse({ name: 'Top', description: null, allowedFormats: ['image'], reason: 'why' }).success).toBe(true);
  });

  it('keeps the link lifetime between a minute and a day, and makes it editable', () => {
    expect(redirectTtlMinutesSchema.safeParse(1).success).toBe(true);
    expect(redirectTtlMinutesSchema.safeParse(1440).success).toBe(true);
    expect(redirectTtlMinutesSchema.safeParse(0).success).toBe(false);
    expect(redirectTtlMinutesSchema.safeParse(1441).success).toBe(false);
    expect(configValueSchema('ads.redirect_ttl_minutes')).toBe(redirectTtlMinutesSchema);
    expect(isEditableConfigKey('ads.redirect_ttl_minutes')).toBe(true);
  });

  it('describes the public answer as one ad or null', () => {
    expect(adSelectionSchema.safeParse({ ad: null }).success).toBe(true);
    expect(adSelectionSchema.safeParse({ ad: { id, title: 'x', imageUrl: '/public/media/a/card', clickUrl: '/api/ads/go?t=a', openInNewTab: true } }).success).toBe(true);
  });
});
