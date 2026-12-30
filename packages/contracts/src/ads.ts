import { z } from 'zod';
import { httpUrlSchema, idSchema, localeCodeSchema, timestampSchema } from './common';
import { adDeviceTargets, adEventTypes, adFormats, advertiserStatuses, campaignStatuses } from './enums';

/** Advertising transport schemas (Epic G). */

export const advertiserSchema = z.object({
  id: idSchema,
  name: z.string(),
  website: httpUrlSchema.nullable(),
  status: z.enum(advertiserStatuses),
});
export type Advertiser = z.infer<typeof advertiserSchema>;

/** Newsroom-only: adds private commercial contact and billing data. */
export const advertiserAdminSchema = advertiserSchema.extend({
  contactName: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  billingInfo: z.string().nullable(),
});
export type AdvertiserAdmin = z.infer<typeof advertiserAdminSchema>;

export const adCampaignSchema = z
  .object({
    id: idSchema,
    advertiserId: idSchema,
    name: z.string(),
    status: z.enum(campaignStatuses),
    startAt: timestampSchema.nullable(),
    endAt: timestampSchema.nullable(),
    budget: z.number().nonnegative().nullable(),
  })
  .refine((c) => !c.startAt || !c.endAt || new Date(c.endAt) > new Date(c.startAt), {
    message: 'endAt must be after startAt',
    path: ['endAt'],
  });
export type AdCampaign = z.infer<typeof adCampaignSchema>;

export const adPlacementSchema = z.object({
  id: idSchema,
  key: z.string().min(1),
  name: z.string(),
  description: z.string().nullable(),
  allowedFormats: z.array(z.enum(adFormats)).min(1),
});
export type AdPlacement = z.infer<typeof adPlacementSchema>;

export const adSchema = z
  .object({
    id: idSchema,
    campaignId: idSchema,
    placementId: idSchema,
    title: z.string(),
    format: z.enum(adFormats),
    mediaAssetId: idSchema.nullable(),
    html: z.string().nullable(),
    targetUrl: httpUrlSchema,
    openInNewTab: z.boolean(),
    priority: z.number().int(),
    weight: z.number().int().min(1),
    deviceTarget: z.enum(adDeviceTargets),
    locale: localeCodeSchema.nullable(),
    categoryIds: z.array(idSchema),
    active: z.boolean(),
  })
  .refine((a) => a.format !== 'image' || a.mediaAssetId !== null, { message: 'image ads need mediaAssetId', path: ['mediaAssetId'] })
  .refine((a) => a.format !== 'html' || (a.html ?? '').trim().length > 0, { message: 'html ads need html', path: ['html'] });
export type Ad = z.infer<typeof adSchema>;

/** Public beacon input. Field lengths match the database caps. */
export const adEventInputSchema = z.object({
  eventType: z.enum(adEventTypes),
  adId: idSchema,
  placementKey: z.string().max(100).optional(),
  path: z.string().max(2048).optional(),
  referrer: z.string().max(2048).optional(),
});
export type AdEventInput = z.infer<typeof adEventInputSchema>;

/** Image creatives only at launch (ADR-070). HTML creatives need their own review first. */
export const adImageFormats = ['image'] as const;

/** What the public site gets for a placement: one ad, or null when nothing is live for the reader. */
export const adSelectionSchema = z.object({
  ad: z
    .object({
      id: idSchema,
      title: z.string(),
      imageUrl: z.string(),
      clickUrl: z.string(),
      openInNewTab: z.boolean(),
    })
    .nullable(),
});
export type AdSelection = z.infer<typeof adSelectionSchema>;

/** Body for the editor's writes. Every change carries the reason, which is audited (docs/12). */
const reasonSchema = z.string().trim().min(3).max(500);

export const advertiserInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  website: httpUrlSchema.nullable(),
  contactName: z.string().trim().max(200).nullable(),
  email: z.string().trim().max(254).nullable(),
  phone: z.string().trim().max(50).nullable(),
  billingInfo: z.string().max(2000).nullable(),
  status: z.enum(advertiserStatuses),
  /** Required for a change, not for a new advertiser; the service enforces it for updates. */
  expectedVersion: z.number().int().positive().optional(),
  reason: reasonSchema,
});
export type AdvertiserInput = z.infer<typeof advertiserInputSchema>;

export const adCampaignInputSchema = z
  .object({
    advertiserId: idSchema,
    name: z.string().trim().min(1).max(200),
    status: z.enum(campaignStatuses),
    startAt: timestampSchema.nullable(),
    endAt: timestampSchema.nullable(),
    budget: z.number().nonnegative().max(100_000_000).nullable(),
    expectedVersion: z.number().int().positive().optional(),
    reason: reasonSchema,
  })
  .refine((c) => !c.startAt || !c.endAt || new Date(c.endAt) > new Date(c.startAt), {
    message: 'endAt must be after startAt',
    path: ['endAt'],
  });
export type AdCampaignInput = z.infer<typeof adCampaignInputSchema>;

export const adPlacementInputSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(500).nullable(),
  allowedFormats: z.array(z.enum(adImageFormats)).min(1),
  expectedVersion: z.number().int().positive().optional(),
  reason: reasonSchema,
});
export type AdPlacementInput = z.infer<typeof adPlacementInputSchema>;

export const adInputSchema = z
  .object({
    campaignId: idSchema,
    placementId: idSchema,
    title: z.string().trim().min(1).max(200),
    format: z.enum(adImageFormats),
    mediaAssetId: idSchema,
    targetUrl: httpUrlSchema,
    openInNewTab: z.boolean(),
    priority: z.number().int().min(-100).max(100),
    weight: z.number().int().min(1).max(100),
    deviceTarget: z.enum(adDeviceTargets),
    locale: localeCodeSchema.nullable(),
    categoryIds: z.array(idSchema).max(50),
    active: z.boolean(),
    expectedVersion: z.number().int().positive().optional(),
    reason: reasonSchema,
  });
export type AdInput = z.infer<typeof adInputSchema>;

/**
 * The configuration value for the redirect link lifetime, in minutes (ADR-070, ADR-084). A link is made when the page
 * is drawn and followed when the reader gets to the ad, which can be long after.
 */
export const redirectTtlMinutesSchema = z.number().int().min(1).max(1440);
