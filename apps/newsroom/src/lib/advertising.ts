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

/** The image picker only offers images the API will accept for a booking: ready, and cleared for the web. */
export interface BookableImage {
  id: string;
  label: string;
}

export function bookableImages(items: Array<{ id: string; originalFilename: string | null; processingState: string; permittedChannels: string[] }>): BookableImage[] {
  return items
    .filter((m) => m.processingState === 'ready' && m.permittedChannels.includes('web'))
    .map((m) => ({ id: m.id, label: m.originalFilename ?? m.id }));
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
