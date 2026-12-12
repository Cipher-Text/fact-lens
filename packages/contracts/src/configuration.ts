import { z } from 'zod';
import { timestampSchema } from './common';
import { redirectTtlMinutesSchema } from './ads';

/**
 * Editorial/runtime configuration (docs/21 tier 3). Each key has a value schema, so a bad
 * admin edit is rejected server-side. Retention rules are defined but have no seeded value:
 * the policies are open questions (docs/19, 4, 9 and 10).
 */

export const workflowTransitions = ['editor_review', 'fact_check', 'ready', 'publish', 'correct', 'archive'] as const;

export const workflowPolicySchema = z.object({
  factCheckRequired: z.boolean(),
  /** Capability that gates each transition (docs/06). */
  requiredCapability: z.record(z.enum(workflowTransitions), z.string().min(1)),
});
export type WorkflowPolicy = z.infer<typeof workflowPolicySchema>;

/** Bounds keep an edit from turning a limit off (0) or making it meaningless (a week-long window). */
export const RATE_LIMIT_MAX = 100_000;
export const RATE_LIMIT_WINDOW_MAX_SECONDS = 86_400;

export const rateLimitSchema = z.object({
  limit: z.number().int().min(1).max(RATE_LIMIT_MAX),
  windowSeconds: z.number().int().min(1).max(RATE_LIMIT_WINDOW_MAX_SECONDS),
});

/**
 * The floor on sign-in attempts (docs/12, ADR-058): from one address at most this many attempts a minute, on average.
 * An edit may tighten sign-in during an attack, never loosen it past this. Code enforces it; the row cannot override it.
 */
export const LOGIN_MAX_ATTEMPTS_PER_MINUTE = 20;

export const loginRateLimitSchema = rateLimitSchema.refine(
  (v) => v.limit * 60 <= LOGIN_MAX_ATTEMPTS_PER_MINUTE * v.windowSeconds,
  { message: `At most ${LOGIN_MAX_ATTEMPTS_PER_MINUTE} sign-in attempts a minute from one address` },
);
export type RateLimit = z.infer<typeof rateLimitSchema>;

export const aiUseCases = [
  'headline_suggestions', 'translation', 'summary', 'rewrite', 'taxonomy_suggestions', 'alt_text_captions',
] as const;

export const aiUseCasePolicySchema = z.object({
  provider: z.string().min(1),
  /** Model alias; null until an operator chooses one. */
  model: z.string().min(1).nullable(),
  monthlyBudgetUsd: z.number().nonnegative().max(100_000),
});
export type AiUseCasePolicy = z.infer<typeof aiUseCasePolicySchema>;

export const retentionRuleSchema = z.object({ days: z.number().int().positive() });
export type RetentionRule = z.infer<typeof retentionRuleSchema>;

export const rateLimitNames = [
  'login', 'search', 'ingestion', 'upload', 'ad_redirect', 'news_view_beacon',
  'newsletter_subscribe', 'card_generation', 'ai',
] as const;

/**
 * The public site's social accounts, in the order the footer and the menu show them. A network with no
 * address keeps the site's default link. An address must be on that network's own domain, so a typing slip
 * or a bad edit cannot put a stranger's site in the footer.
 */
export const socialNetworks = ['facebook', 'youtube', 'x', 'instagram', 'linkedin'] as const;
export type SocialNetwork = (typeof socialNetworks)[number];

const socialHosts: Record<SocialNetwork, readonly string[]> = {
  facebook: ['facebook.com', 'fb.com'],
  youtube: ['youtube.com', 'youtu.be'],
  x: ['x.com', 'twitter.com'],
  instagram: ['instagram.com'],
  linkedin: ['linkedin.com'],
};

const onDomain = (host: string, domains: readonly string[]) => domains.some((d) => host === d || host.endsWith(`.${d}`));

/** True when `url` is an https address on the network's own domain. */
export function isSocialUrl(network: SocialNetwork, url: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !u.password && onDomain(u.hostname.toLowerCase(), socialHosts[network]);
  } catch {
    return false;
  }
}

/** What an editor saves: an address per network, or null / left out for the default. */
export const socialLinksSchema = z
  .object(Object.fromEntries(socialNetworks.map((n) => [n, z.string().trim().max(300).nullish()])) as Record<SocialNetwork, z.ZodOptional<z.ZodNullable<z.ZodString>>>)
  .strict()
  .superRefine((links, ctx) => {
    for (const n of socialNetworks) {
      const url = links[n];
      if (url && !isSocialUrl(n, url)) ctx.addIssue({ code: 'custom', path: [n], message: `must be an https address on ${socialHosts[n][0]}` });
    }
  });
export type SocialLinks = z.infer<typeof socialLinksSchema>;

/** What the public site gets: only the networks that have an address. */
export const publicSocialLinksSchema = z.object({
  links: z.array(z.object({ network: z.enum(socialNetworks), url: z.string() })),
});
export type PublicSocialLinks = z.infer<typeof publicSocialLinksSchema>;

/** The site's contact details, from the deployment settings. A detail that is not set is null. */
export const publicContactSchema = z.object({
  email: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
});
export type PublicContact = z.infer<typeof publicContactSchema>;

/** Words a minute for each language (doc 24). A language with no rate uses the English one. */
export const readingRateSchema = z.number().int().min(50).max(600);
export const readingRatesSchema = z.object({ en: readingRateSchema, 'bn-BD': readingRateSchema }).catchall(readingRateSchema);
export type ReadingRates = z.infer<typeof readingRatesSchema>;
export const DEFAULT_READING_RATES: ReadingRates = { en: 230, 'bn-BD': 170 };

/** Picks the value schema for a configuration key, or undefined for an unknown key. */
export function configValueSchema(key: string): z.ZodType | undefined {
  if (key === 'workflow.transition_policy') return workflowPolicySchema;
  if (key === 'rate_limit.login') return loginRateLimitSchema;
  if (key === 'ads.redirect_ttl_minutes') return redirectTtlMinutesSchema;
  if (key.startsWith('rate_limit.')) return rateLimitSchema;
  if (key.startsWith('ai.use_case.')) return aiUseCasePolicySchema;
  if (key.startsWith('retention.')) return retentionRuleSchema;
  if (key === 'reading.words_per_minute') return readingRatesSchema;
  return undefined;
}

export function parseConfigValue(key: string, value: unknown): unknown {
  const schema = configValueSchema(key);
  if (!schema) throw new Error(`Unknown configuration key: ${key}`);
  return schema.parse(value);
}

/**
 * Rate limits that some code reads from their configuration row today. A limit with no reader would look editable
 * and change nothing, so it is not editable until its endpoint reads it (runtime-configuration plan, R3 and R4).
 */
export const wiredRateLimitNames = ['login', 'search', 'upload', 'news_view_beacon', 'card_generation', 'ad_redirect'] as const;

/** AI budgets: no AI gateway reads them yet, so none is editable (runtime-configuration plan, R3). */
export const wiredAiUseCases = [] as const;

/**
 * Keys an editor may change from the newsroom (runtime-configuration plan, decision 1): the rate limits and
 * the AI budgets that something reads. The workflow policy stays governed by its own screen, retention has no value
 * yet, and the reading rates are not in the first slice.
 */
export function isEditableConfigKey(key: string): boolean {
  if (key.startsWith('rate_limit.')) return (wiredRateLimitNames as readonly string[]).includes(key.slice('rate_limit.'.length));
  if (key.startsWith('ai.use_case.')) return (wiredAiUseCases as readonly string[]).includes(key.slice('ai.use_case.'.length));
  // Read by the redirect on each click (ADR-070), so it is editable.
  if (key === 'ads.redirect_ttl_minutes') return true;
  return false;
}

/** What an editor sends to change a value. `expectedVersion` stops a stale edit overwriting a newer one. */
export const configurationUpdateSchema = z.object({
  value: z.unknown(),
  expectedVersion: z.number().int().positive(),
  /** Required: every runtime change is audited with its reason (docs/12). */
  reason: z.string().trim().min(3).max(500),
});
export type ConfigurationUpdate = z.infer<typeof configurationUpdateSchema>;

export const configurationSchema = z.object({
  key: z.string(),
  scope: z.string(),
  value: z.unknown(),
  version: z.number().int().positive(),
  updatedAt: timestampSchema,
});
export type Configuration = z.infer<typeof configurationSchema>;

export const featureFlagKeys = [
  'ai.assist', 'ai.rewrite', 'ingestion.rss', 'ingestion.telegram', 'ads.serving', 'ads.redirect',
  'newsletter.subscribe', 'analytics.news_views', 'analytics.ga4', 'cards.generation', 'distribution.facebook',
] as const;
export type FeatureFlagKey = (typeof featureFlagKeys)[number];

/**
 * Flags that some code reads today. A flag with no reader turns nothing on or off, so the newsroom says so next to
 * it (runtime-configuration plan, R6). The others have their feature still to build; each joins this list when its
 * feature reads the flag.
 */
export const wiredFeatureFlagKeys = ['ai.assist', 'ingestion.rss', 'analytics.news_views', 'cards.generation', 'ads.serving', 'ads.redirect'] as const satisfies readonly FeatureFlagKey[];

export const featureFlagSchema = z.object({
  key: z.string(),
  enabled: z.boolean(),
  description: z.string(),
  updatedAt: timestampSchema,
});
export type FeatureFlag = z.infer<typeof featureFlagSchema>;

/** Used when no `workflow.transition_policy` row exists. Matches the seeded global row. */
export const defaultWorkflowPolicy: WorkflowPolicy = {
  factCheckRequired: false,
  requiredCapability: {
    editor_review: 'news.submit',
    fact_check: 'news.review',
    ready: 'news.fact_check',
    publish: 'news.publish',
    correct: 'news.correct',
    archive: 'news.publish',
  },
};
