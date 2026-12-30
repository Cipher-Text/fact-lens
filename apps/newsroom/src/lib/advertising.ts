import { z } from 'zod';
import { idSchema, timestampSchema } from '@fact-lens/contracts';

/** The advertising records as the editors' API returns them (ADR-070). Shared by the page and the editor. */
export const advertiserViewSchema = z.object({
  id: idSchema,
  name: z.string(),
  website: z.string().nullable(),
  status: z.enum(['active', 'archived']),
  contactName: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  billingInfo: z.string().nullable(),
  version: z.number().int().positive(),
});
export type AdvertiserView = z.infer<typeof advertiserViewSchema>;

export const campaignViewSchema = z.object({
  id: idSchema,
  advertiserId: idSchema,
  name: z.string(),
  status: z.enum(['draft', 'active', 'paused', 'ended']),
  startAt: timestampSchema.nullable(),
  endAt: timestampSchema.nullable(),
  budget: z.number().nullable(),
  version: z.number().int().positive(),
});
export type CampaignView = z.infer<typeof campaignViewSchema>;

export const placementViewSchema = z.object({
  id: idSchema,
  key: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  allowedFormats: z.array(z.string()),
  version: z.number().int().positive(),
});
export type PlacementView = z.infer<typeof placementViewSchema>;

export const adViewSchema = z.object({
  id: idSchema,
  campaignId: idSchema,
  placementId: idSchema,
  title: z.string(),
  format: z.string(),
  mediaAssetId: idSchema.nullable(),
  targetUrl: z.string(),
  openInNewTab: z.boolean(),
  priority: z.number().int(),
  weight: z.number().int(),
  deviceTarget: z.enum(['all', 'desktop', 'mobile']),
  locale: z.string().nullable(),
  categoryIds: z.array(idSchema),
  active: z.boolean(),
  version: z.number().int().positive(),
});
export type AdView = z.infer<typeof adViewSchema>;

/**
 * The image picker offers images that can be shown in a slot: ready, cleared for the web, rights not expired, and with
 * the wide copy the public site asks for (a generated social card has no such copy, and would draw a broken picture).
 */
export interface BookableImage {
  id: string;
  label: string;
  size: string | null;
}

interface LibraryImage {
  id: string;
  originalFilename: string | null;
  processingState: string;
  permittedChannels: string[];
  width: number | null;
  height: number | null;
  rightsExpiresAt: string | null;
  variants: Array<{ name: string }>;
}

export function bookableImages(items: LibraryImage[], now: number = Date.now()): BookableImage[] {
  return items
    .filter((m) => m.processingState === 'ready' && m.permittedChannels.includes('web'))
    .filter((m) => !m.rightsExpiresAt || Date.parse(m.rightsExpiresAt) > now)
    .filter((m) => m.variants.some((v) => v.name === 'hero'))
    .map((m) => {
      const size = m.width && m.height ? `${m.width}×${m.height}` : null;
      return { id: m.id, label: m.originalFilename ?? 'Untitled image', size };
    });
}

/** The box each slot reserves on the public site (AdSlot.tsx in apps/web), so artwork can be made to fit. */
export const slotSizes: Record<string, string> = {
  'ad-top': 'Desktop 970×250 · tablet 728×90 · phone 320×100',
  'ad-band': 'Desktop 970×250 · tablet 728×90 · phone 300×250',
  'ad-inset': 'Wide desktop 728×90 · otherwise 300×250',
  'ad-rail': '300×600 · desktop only (hidden below 1024 wide)',
};

export interface AdState {
  label: 'Live' | 'Scheduled' | 'Ended' | 'Off' | 'Blocked';
  why: string | null;
  tone: 'good' | 'info' | 'neutral' | 'bad';
}

/** A campaign's state from its status and dates, as the API judges it when it chooses an ad (ADR-083). */
export function campaignState(campaign: CampaignView, now: number = Date.now()): AdState {
  if (campaign.status === 'draft') return { label: 'Off', why: 'Campaign is a draft', tone: 'neutral' };
  if (campaign.status === 'paused') return { label: 'Off', why: 'Campaign is paused', tone: 'neutral' };
  if (campaign.status === 'ended' || (campaign.endAt && Date.parse(campaign.endAt) <= now)) {
    return { label: 'Ended', why: null, tone: 'neutral' };
  }
  if (campaign.startAt && Date.parse(campaign.startAt) > now) return { label: 'Scheduled', why: null, tone: 'info' };
  return { label: 'Live', why: null, tone: 'good' };
}

/** Whether readers can be shown this ad, and if not, the first thing to change. The site's switches are not included. */
export function adState(
  ad: AdView, campaigns: CampaignView[], advertisers: AdvertiserView[], images: BookableImage[], now: number = Date.now(),
): AdState {
  if (!ad.active) return { label: 'Off', why: 'Ad is switched off', tone: 'neutral' };
  const campaign = campaigns.find((c) => c.id === ad.campaignId);
  if (!campaign) return { label: 'Blocked', why: 'Campaign is missing', tone: 'bad' };
  if (advertisers.find((a) => a.id === campaign.advertiserId)?.status !== 'active') {
    return { label: 'Blocked', why: 'Advertiser is archived', tone: 'bad' };
  }
  if (!images.some((i) => i.id === ad.mediaAssetId)) return { label: 'Blocked', why: 'Image is no longer cleared for the web', tone: 'bad' };
  return campaignState(campaign, now);
}

/** A datetime-local value (no zone) to an ISO instant, or null when empty. */
export const localToIso = (value: FormDataEntryValue | null): string | null => {
  const text = String(value ?? '').trim();
  return text ? new Date(text).toISOString() : null;
};

export const optionalText = (value: FormDataEntryValue | null): string | null => {
  const text = String(value ?? '').trim();
  return text ? text : null;
};

/** An ISO instant as a datetime-local value in the browser's zone, the inverse of localToIso. */
export function isoToLocal(iso: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
