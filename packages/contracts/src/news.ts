import { z } from 'zod';
import { tiptapBodySchema } from './body';
import { publicMediaSchema } from './media';
import { contributorSchema, mediaAssetSchema, newsRevisionSchema, newsSchema, newsTranslationSchema } from './editorial';
import { idSchema, localeCodeSchema, shortIdSchema, slugSchema, timestampSchema } from './common';
import { contributorRoles, newsFormats, newsStatuses } from './enums';
import { publicContributorSchema } from './contributors';
import { publicTaxonomyRefSchema, taxonomyRegionSchema, taxonomyTagSchema } from './taxonomy';

export const categoryIdsSchema = z
  .array(idSchema)
  .max(10)
  .refine((ids) => new Set(ids).size === ids.length, 'each section once');

export const newsCreateSchema = z.object({
  locale: localeCodeSchema,
  title: z.string().trim().min(1).max(300),
  /** Derived from the title when omitted. */
  slug: slugSchema.optional(),
  deskId: idSchema.nullish(),
  /** The primary section. Must be one of `categoryIds` when both are given; alone it means a single section. */
  categoryId: idSchema.nullish(),
  /** Every section the news item appears in (the news menu). The first is the primary one unless `categoryId` says otherwise. */
  categoryIds: categoryIdsSchema.optional(),
  /** News, analysis or opinion. News when left out. */
  format: z.enum(newsFormats).optional(),
});
export type NewsCreate = z.infer<typeof newsCreateSchema>;

export const translationSaveSchema = z.object({
  title: z.string().trim().min(1).max(300),
  dek: z.string().trim().max(600).nullish(),
  body: tiptapBodySchema,
  slug: slugSchema,
  seoTitle: z.string().trim().max(120).nullish(),
  seoDescription: z.string().trim().max(320).nullish(),
  /** Version of the saved translation this edit started from; null when creating it. */
  expectedVersion: z.number().int().positive().nullable(),
  /** Reading time entered by the editor (doc 24). Blank or null means calculated. */
  readingMinutesOverride: z.number().int().min(1).max(120).nullish(),
});
export type TranslationSave = z.infer<typeof translationSaveSchema>;

export const newsMetaSchema = z
  .object({
    deskId: idSchema.nullable(),
    categoryId: idSchema.nullable(),
    categoryIds: categoryIdsSchema,
    format: z.enum(newsFormats),
    contributors: z
      .array(z.object({ contributorId: idSchema, role: z.enum(contributorRoles), position: z.number().int().min(0).default(0) }))
      .max(50),
  })
  .partial()
  .refine((m) => Object.keys(m).length > 0, { message: 'nothing to change' });
export type NewsMeta = z.infer<typeof newsMetaSchema>;

/** The lead image of the news item's open revision: a picture from the media library, or null to remove it. */
export const leadImageSchema = z.object({ mediaAssetId: idSchema.nullable() });
export type LeadImage = z.infer<typeof leadImageSchema>;

export const revisionCreateSchema = z.object({ reason: z.string().trim().min(3).max(500) });
export type RevisionCreate = z.infer<typeof revisionCreateSchema>;

export const transitionRequestSchema = z
  .object({
    to: z.enum(newsStatuses),
    reason: z.string().trim().min(3).max(500).optional(),
    schedule: z.object({ scheduledFor: timestampSchema, timeZone: z.string().min(1).max(64) }).optional(),
  })
  .refine((t) => (t.to === 'SCHEDULED') === (t.schedule !== undefined), {
    message: 'schedule is required for SCHEDULED and not allowed otherwise',
    path: ['schedule'],
  });
export type TransitionRequest = z.infer<typeof transitionRequestSchema>;

/** A new time for a waiting schedule. `scheduleId` is the one the caller saw, so a stale page cannot move a newer one. */
export const rescheduleRequestSchema = z.object({
  scheduleId: idSchema,
  scheduledFor: timestampSchema,
  timeZone: z.string().min(1).max(64),
});
export type RescheduleRequest = z.infer<typeof rescheduleRequestSchema>;

export const correctionCreateSchema = z.object({
  reason: z.string().trim().min(3).max(500),
  /** Public notice text per locale. At least one locale. */
  notices: z.record(localeCodeSchema, z.string().trim().min(1).max(1000)).refine((n) => Object.keys(n).length > 0, 'at least one notice'),
});
export type CorrectionCreate = z.infer<typeof correctionCreateSchema>;

/** The filters the desk queue shares between its list and its stage counts. */
export const newsFilterSchema = z.object({
  /** Part of a headline, in any language. */
  q: z.string().trim().min(1).max(100).optional(),
  /** A section, matched against every section of the item, not only the primary one. */
  categoryId: idSchema.optional(),
  /** Only items the caller last changed or has an open assignment on. */
  mine: z.enum(['0', '1', 'true', 'false']).transform((v) => v === '1' || v === 'true').optional(),
});
export type NewsFilter = z.infer<typeof newsFilterSchema>;

export const newsListQuerySchema = newsFilterSchema.extend({
  status: z.enum(newsStatuses).optional(),
  deskId: idSchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  cursor: z.string().max(300).optional(),
});
export type NewsListQuery = z.infer<typeof newsListQuerySchema>;

export const newsSummarySchema = newsSchema.extend({ titles: z.record(z.string(), z.string()) });
export type NewsSummary = z.infer<typeof newsSummarySchema>;

export const newsSummaryItemSchema = newsSummarySchema.extend({
  /** When a pending schedule will publish it, if any. */
  scheduledFor: timestampSchema.nullable().default(null),
});
export type NewsSummaryItem = z.infer<typeof newsSummaryItemSchema>;

/** One entry of the publishing calendar: a schedule still to run, or one that failed and was not replaced. */
export const scheduleEntrySchema = z.object({
  scheduleId: z.string(),
  newsId: z.string(),
  scheduledFor: timestampSchema,
  /** The headline in each language the news item has, so the keys are also the languages that will publish. */
  titles: z.record(z.string(), z.string()),
  /** The display name of who scheduled it, when that is an account here. */
  scheduledBy: z.string().nullable(),
  failureReason: z.string().nullable(),
  /** Whether the caller may reschedule or cancel it. It depends on the desk's policy, so the API decides. */
  canChange: z.boolean(),
});
export type ScheduleEntry = z.infer<typeof scheduleEntrySchema>;

export const scheduleListSchema = z.object({ upcoming: z.array(scheduleEntrySchema), failed: z.array(scheduleEntrySchema) });
export type ScheduleList = z.infer<typeof scheduleListSchema>;

export const scheduleQuerySchema = z.object({ newsId: z.string().uuid().optional() }).strict();

/** Numbers for the top of the desk queue. */
export const newsCountsSchema = z.object({
  byStatus: z.record(z.string(), z.number().int().nonnegative()),
  /** Anywhere between a draft and a scheduled publish. */
  inProgress: z.number().int().nonnegative(),
  /** Scheduled to publish today, Dhaka time. */
  dueToday: z.number().int().nonnegative(),
  /** In review, fact check or ready for more than a day without a change. */
  stuck: z.number().int().nonnegative(),
  publishedThisWeek: z.number().int().nonnegative(),
});
export type NewsCounts = z.infer<typeof newsCountsSchema>;

export const newsListSchema = z.object({ items: z.array(newsSummaryItemSchema), nextCursor: z.string().nullable() });
export type NewsList = z.infer<typeof newsListSchema>;

/** A move the news item could make from its current state, and whether the caller may make it. */
export const availableTransitionSchema = z.object({
  to: z.enum(newsStatuses),
  /** The capability that gates this move for this news item's desk. */
  capability: z.string(),
  permitted: z.boolean(),
  reasonRequired: z.boolean(),
  needsSchedule: z.boolean(),
});
export type AvailableTransition = z.infer<typeof availableTransitionSchema>;

export const newsDetailSchema = z.object({
  news: newsSchema,
  /** Latest revision: the one being edited, or the last one saved. */
  revision: newsRevisionSchema,
  editable: z.boolean(),
  translations: z.array(newsTranslationSchema.extend({ version: z.number().int().positive(), updatedAt: timestampSchema })),
  contributors: z.array(z.object({ contributor: contributorSchema, role: z.enum(contributorRoles), position: z.number().int() })),
  media: z.array(mediaAssetSchema.extend({ role: z.string() })),
  /** Tags belong to the news item, in every language. A label per language, so the editor can show what is missing. */
  tags: z.array(taxonomyTagSchema),
  /** The regions the news is about. */
  regions: z.array(taxonomyRegionSchema),
  revisionCount: z.number().int().positive(),
  /** Open review comments. Visible at every hand-off so they are not missed (docs/06). */
  openCommentCount: z.number().int().nonnegative(),
  /** What the caller can do next, so a client never repeats the workflow rules. */
  transitions: z.array(availableTransitionSchema),
});
export type NewsDetail = z.infer<typeof newsDetailSchema>;

export const publicNewsSchema = z.object({
  id: idSchema,
  /** With the slug it makes the address: /story/<slug>-<shortId>. */
  shortId: shortIdSchema,
  format: z.enum(newsFormats),
  locale: localeCodeSchema,
  slug: slugSchema,
  title: z.string(),
  dek: z.string().nullable(),
  body: tiptapBodySchema,
  seoTitle: z.string().nullable(),
  seoDescription: z.string().nullable(),
  publishedAt: timestampSchema,
  updatedAt: timestampSchema,
  contributors: z.array(z.object({ contributor: publicContributorSchema, role: z.enum(contributorRoles) })),
  alternates: z.array(z.object({ locale: localeCodeSchema, slug: slugSchema })),
  corrections: z.array(z.object({ approvedAt: timestampSchema, notice: z.string() })),
  /** The images the body refers to, with what a reader's page needs to show them. */
  media: z.array(publicMediaSchema),
  /** Reading time of this language version: the editor's override, or the calculation (doc 24). */
  readingMinutes: z.number().int().min(1),
  /** The lead image of the published revision, as readers may see it (ready, allowed on the web, rights not expired). Null otherwise. */
  leadImage: publicMediaSchema.nullable(),
  /** In this news item's language only; null / left out when it has no name in that language. */
  category: publicTaxonomyRefSchema.nullable(),
  /** Every section the item appears in, the primary one first. */
  categories: z.array(publicTaxonomyRefSchema),
  /** The regions the item is about, in the page's language. */
  regions: z.array(publicTaxonomyRefSchema),
  tags: z.array(publicTaxonomyRefSchema),
});
export type PublicNews = z.infer<typeof publicNewsSchema>;

/** The Read next picks an editor sets on a news item (docs/23 section 5): up to three, each in a position 1 to 3. */
export const newsRelatedSchema = z
  .object({
    related: z
      .array(z.object({ newsId: idSchema, position: z.number().int().min(1).max(3) }).strict())
      .max(3),
  })
  .strict()
  .superRefine((value, ctx) => {
    const ids = value.related.map((r) => r.newsId);
    const positions = value.related.map((r) => r.position);
    if (new Set(ids).size !== ids.length) ctx.addIssue({ code: 'custom', path: ['related'], message: 'A news item can be picked only once' });
    if (new Set(positions).size !== positions.length) ctx.addIssue({ code: 'custom', path: ['related'], message: 'Each position can be used once' });
  });
export type NewsRelated = z.infer<typeof newsRelatedSchema>;
