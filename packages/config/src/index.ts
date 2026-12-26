import { z } from 'zod';

/**
 * Typed deployment/environment config only. Editorial and runtime
 * configuration and feature flags are DB-backed (docs/21), not read here.
 */
/** A text setting where an empty value means "not set". */
const optionalText = (max: number) =>
  z.string().optional().transform((v) => v?.trim() || undefined).pipe(z.string().max(max).optional());
/** An https address where an empty value means "not set". The API also checks that it is on the network's own domain. */
const optionalHttpsUrl = optionalText(300).pipe(
  z.string().url().refine((v) => v.startsWith('https://'), 'must be an https address').optional(),
);

export type ServiceName = 'api' | 'worker' | 'newsroom' | 'web';

/**
 * The secrets each service owns (docs/plans/deployment/env-matrix.md). In production a service refuses to start when
 * it is given a secret that belongs to another service, so one shared environment file cannot widen what a service
 * holds. The worker and the API share INTERNAL_API_TOKEN, and the API also owns the database and Redis addresses.
 */
export const SERVICE_SECRETS: Record<ServiceName, readonly string[]> = {
  api: ['DATABASE_URL', 'REDIS_URL', 'INTERNAL_API_TOKEN', 'AUTH_SIGNING_KEY', 'AUTH_ENCRYPTION_KEY', 'RESEND_API_KEY', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY', 'GEMINI_API_KEY', 'POLL_HASH_SECRET', 'ADS_REDIRECT_SECRET'],
  worker: ['DATABASE_URL', 'REDIS_URL', 'INTERNAL_API_TOKEN'],
  newsroom: ['SESSION_SECRET', 'OIDC_CLIENT_SECRET'],
  web: [],
};

/** Production only: refuses a secret that belongs to another service. Unset and blank values are fine. */
export function refuseForeignSecrets(source: Record<string, string | undefined>, service: ServiceName): void {
  if (source.NODE_ENV !== 'production') return;
  const owned = new Set<string>(SERVICE_SECRETS[service]);
  const issues: string[] = [];
  for (const other of Object.keys(SERVICE_SECRETS) as ServiceName[]) {
    if (other === service) continue;
    for (const key of SERVICE_SECRETS[other]) {
      if (!owned.has(key) && source[key]?.trim()) {
        issues.push(`${key}: must not be set in the ${service} service: it is the ${other} service's secret`);
      }
    }
  }
  if (issues.length > 0) throw new Error(`Invalid environment: ${issues.join('; ')}`);
}

export const apiEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().default('0.0.0.0'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  // OIDC (provider-neutral). Unset in development means every protected route returns 401.
  OIDC_ISSUER: z.string().url().optional(),
  OIDC_AUDIENCE: z.string().min(1).optional(),
  OIDC_JWKS_URI: z.string().url().optional(),
  /** Claim holding role keys; a dotted path such as `realm_access.roles` is allowed. */
  OIDC_ROLES_CLAIM: z.string().min(1).default('roles'),
  OIDC_REQUIRE_MFA: z.stringbool().default(true),
  // Sign-in inside the backend (ADR-046, docs/plans/auth-in-app.md). Generate both with
  // `pnpm --filter @fact-lens/api auth:keygen`. The signing key is a base64 PKCS#8 PEM of an ES256 private key;
  // the encryption key is base64 of 32 random bytes. Production needs all four settings below.
  AUTH_SIGNING_KEY: z.string().min(1).optional(),
  AUTH_ENCRYPTION_KEY: z.string().min(1).optional(),
  /** The issuer written into the backend's tokens, for example https://api.example.org. */
  AUTH_ISSUER: z.string().url().optional(),
  AUTH_AUDIENCE: z.string().min(1).default('fact-lens-api'),
  /** The newsroom's public address, where invitation links point. Shared with the newsroom's own setting. */
  NEWSROOM_BASE_URL: z.string().url().optional(),
  /** Email through Resend (ADR-063): the key and the sender, for example "Fact Lens <no-reply@mail.example.org>". Both or neither. */
  RESEND_API_KEY: z.string().optional().transform((v) => v?.trim() || undefined),
  MAIL_FROM: z.string().optional().transform((v) => v?.trim() || undefined),
  /** Shared secret for the worker's calls to /internal. Unset disables those endpoints. */
  INTERNAL_API_TOKEN: z.string().min(32).optional(),
  // Object storage for media. `fs` writes to a local folder (development); `s3` is any S3-compatible
  // store such as Cloudflare R2 or RustFS.
  STORAGE_DRIVER: z.enum(['fs', 's3']).default('fs'),
  FS_STORAGE_DIR: z.string().min(1).default('.data/media'),
  S3_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().min(1).default('auto'),
  S3_BUCKET: z.string().min(1).optional(),
  S3_ACCESS_KEY_ID: z.string().min(1).optional(),
  S3_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  S3_FORCE_PATH_STYLE: z.stringbool().default(false),
  MAX_UPLOAD_MB: z.coerce.number().int().min(1).max(25).default(10),
  /** Gemini API key for the newsroom's writing suggestions. Unset turns the suggestion endpoint off. */
  GEMINI_API_KEY: z.string().optional().transform((v) => v?.trim() || undefined),
  GEMINI_MODEL: z.string().min(1).default('gemini-2.5-flash'),
  /** Keys the hashes behind poll votes. Unset, it is derived from INTERNAL_API_TOKEN; with neither, voting is off. */
  POLL_HASH_SECRET: z.string().min(32).optional(),
  // Signs the ad click links (ADR-070). Unset means the click endpoint refuses every link.
  ADS_REDIRECT_SECRET: z.string().optional().transform((v) => v?.trim() || undefined).pipe(z.string().min(32).optional()),
  // The public site's identity: its social accounts and contact details. They are deployment settings, not
  // editorial data, so they come from here and nowhere else. Empty means not set: the site keeps its default
  // social links (each network's front page) and shows no contact detail.
  SITE_SOCIAL_FACEBOOK_URL: optionalHttpsUrl,
  SITE_SOCIAL_YOUTUBE_URL: optionalHttpsUrl,
  SITE_SOCIAL_X_URL: optionalHttpsUrl,
  SITE_SOCIAL_INSTAGRAM_URL: optionalHttpsUrl,
  SITE_SOCIAL_LINKEDIN_URL: optionalHttpsUrl,
  SITE_CONTACT_EMAIL: optionalText(320).pipe(z.string().email().optional()),
  SITE_CONTACT_PHONE: optionalText(40),
  SITE_CONTACT_ADDRESS: optionalText(300),
  /** The public site's own host names, comma separated, so a visit from one of its pages to another counts as internal in the view statistics. */
  PUBLIC_SITE_HOSTS: z.string().optional().transform((v) => (v ?? '').split(',').map((h) => h.trim().toLowerCase()).filter(Boolean)),
  /**
   * Set when the API sits behind the public site, which passes on the reader's address in X-Forwarded-For
   * (the API then uses it for poll votes and view counts). Only behind a proxy you control: otherwise anyone can fake it.
   */
  TRUST_PROXY: z.stringbool().default(false),
  /** Development only (ADR-064): lets the newsroom sign in as a seeded dev account without a password or a code. Refused in production. */
  DEV_QUICK_LOGIN: z.stringbool().default(false),
  /** How long a newsroom sign-in lasts, in hours, from the password and code step (ADR-076). Default 8; at most 720 (30 days). */
  SESSION_HOURS: z.coerce.number().int().min(1).max(720).default(8),
}).superRefine((env, ctx) => {
  if (env.STORAGE_DRIVER === 's3') {
    for (const key of ['S3_BUCKET', 'S3_ACCESS_KEY_ID', 'S3_SECRET_ACCESS_KEY'] as const) {
      if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'required when STORAGE_DRIVER is s3' });
    }
  }
  if (env.NODE_ENV === 'production' && env.STORAGE_DRIVER !== 's3') {
    ctx.addIssue({ code: 'custom', path: ['STORAGE_DRIVER'], message: 'must be s3 in production' });
  }
  if (Boolean(env.RESEND_API_KEY) !== Boolean(env.MAIL_FROM)) {
    ctx.addIssue({ code: 'custom', path: [env.RESEND_API_KEY ? 'MAIL_FROM' : 'RESEND_API_KEY'], message: 'email needs both RESEND_API_KEY and MAIL_FROM' });
  }
  const signInConfigured = Boolean(env.AUTH_SIGNING_KEY || env.AUTH_ENCRYPTION_KEY);
  if (signInConfigured || env.NODE_ENV === 'production') {
    for (const key of ['AUTH_SIGNING_KEY', 'AUTH_ENCRYPTION_KEY', 'AUTH_ISSUER', 'NEWSROOM_BASE_URL'] as const) {
      if (!env[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'required for sign-in inside the backend' });
    }
    if (env.AUTH_ENCRYPTION_KEY && Buffer.from(env.AUTH_ENCRYPTION_KEY, 'base64').length !== 32) {
      ctx.addIssue({ code: 'custom', path: ['AUTH_ENCRYPTION_KEY'], message: 'must be base64 of exactly 32 bytes' });
    }
  }
  if (env.NODE_ENV === 'production') {
    if (!env.INTERNAL_API_TOKEN) ctx.addIssue({ code: 'custom', path: ['INTERNAL_API_TOKEN'], message: 'required in production' });
    if (env.DEV_QUICK_LOGIN) ctx.addIssue({ code: 'custom', path: ['DEV_QUICK_LOGIN'], message: 'must be off in production: it signs in without a password or a code' });
  }
});

export type ApiEnv = z.infer<typeof apiEnvSchema>;

export function loadApiEnv(source: Record<string, string | undefined> = process.env): ApiEnv {
  refuseForeignSecrets(source, 'api');
  const parsed = apiEnvSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment: ${issues}`);
  }
  return parsed.data;
}

/** For CLI tools (migrations, seed) that need the database but not Redis. */
export const databaseEnvSchema = z.object({
  DATABASE_URL: z.string().url(),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  /** Seeds one dev account per role for the newsroom's quick sign-in (ADR-064). Refused in production. */
  DEV_QUICK_LOGIN: z.stringbool().default(false),
}).superRefine((env, ctx) => {
  if (env.NODE_ENV === 'production' && env.DEV_QUICK_LOGIN) ctx.addIssue({ code: 'custom', path: ['DEV_QUICK_LOGIN'], message: 'must be off in production: it signs in without a password or a code' });
});
export type DatabaseEnv = z.infer<typeof databaseEnvSchema>;

export function loadDatabaseEnv(source: Record<string, string | undefined> = process.env): DatabaseEnv {
  const parsed = databaseEnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
  }
  return parsed.data;
}

/** Settings for the public site's server side (apps/web). Read from its own environment, never from the root .env. */
export const webEnvSchema = z.object({
  /**
   * Set when the site runs behind one proxy that appends the reader's address to X-Forwarded-For. The site then passes
   * that address to the API for poll votes and view counts. Only behind a proxy you control: otherwise anyone can fake it.
   */
  SITE_TRUST_PROXY: z.stringbool().default(false),
});
export type WebEnv = z.infer<typeof webEnvSchema>;

export function loadWebEnv(source: Record<string, string | undefined> = process.env): WebEnv {
  refuseForeignSecrets(source, 'web');
  const parsed = webEnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ')}`);
  }
  return parsed.data;
}

export const workerEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  /** Base URL of the API, reached over the private network. */
  API_BASE_URL: z.string().url(),
  INTERNAL_API_TOKEN: z.string().min(32),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
  WORKER_HEALTH_PORT: z.coerce.number().int().min(1).max(65535).default(4100),
  /** The address the health endpoint listens on. Loopback by default: a probe from another host needs a wider address. */
  WORKER_HEALTH_HOST: z.string().min(1).default('127.0.0.1'),
  OUTBOX_POLL_MS: z.coerce.number().int().min(100).default(1000),
  SCHEDULE_SCAN_MS: z.coerce.number().int().min(1000).default(30000),
  JOB_CONCURRENCY: z.coerce.number().int().min(1).max(50).default(5),
  /** How often the worker looks for RSS feeds that are due. Each feed has its own interval. */
  FEED_SCAN_MS: z.coerce.number().int().min(10000).default(60000),
  /** How often the worker adds the finished hours of the view counters to the durable table. */
  ANALYTICS_ROLLUP_MS: z.coerce.number().int().min(10000).default(300000),
  /** Development only: allow a feed on this machine or network. Off, a feed on a private address is refused. */
  FEED_ALLOW_PRIVATE_HOSTS: z.stringbool().default(false),
}).superRefine((env, ctx) => {
  if (env.NODE_ENV === 'production' && env.FEED_ALLOW_PRIVATE_HOSTS) {
    ctx.addIssue({ code: 'custom', path: ['FEED_ALLOW_PRIVATE_HOSTS'], message: 'must be off in production: a feed on a private address would reach inside the network' });
  }
});
export type WorkerEnv = z.infer<typeof workerEnvSchema>;

export function loadWorkerEnv(source: Record<string, string | undefined> = process.env): WorkerEnv {
  refuseForeignSecrets(source, 'worker');
  const parsed = workerEnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ')}`);
  }
  return parsed.data;
}

/** Settings for the newsroom's server side. Secrets stay on the server; nothing here reaches the browser. */
export const newsroomEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  /** The public origin of the newsroom, used for the OIDC redirect URI and the origin check on writes. */
  NEWSROOM_BASE_URL: z.string().url(),
  /** Where the browser's requests are forwarded to, over the private network. */
  API_BASE_URL: z.string().url(),
  /** Unused since sign-in moved into the backend (ADR-046); kept so existing environment files still load. */
  OIDC_ISSUER: z.string().url().optional(),
  OIDC_CLIENT_ID: z.string().min(1).optional(),
  /** Unset for a public client using PKCE only. */
  OIDC_CLIENT_SECRET: z.string().min(1).optional(),
  OIDC_SCOPE: z.string().min(1).default('openid profile'),
  /** Encrypts the session cookie. 32+ characters, random, never reused across environments. */
  SESSION_SECRET: z.string().min(32),
  /**
   * Set when the newsroom sits behind one proxy that appends the editor's address to X-Forwarded-For. Off, the newsroom
   * passes no address on, and the API counts sign-in attempts per the newsroom's own address (fail-closed).
   */
  NEWSROOM_TRUST_PROXY: z.stringbool().default(false),
  /** Development only (ADR-064): shows the dev accounts on the sign-in page, one click each. Refused in production. */
  DEV_QUICK_LOGIN: z.stringbool().default(false),
}).superRefine((env, ctx) => {
  if (env.NODE_ENV === 'production' && env.DEV_QUICK_LOGIN) ctx.addIssue({ code: 'custom', path: ['DEV_QUICK_LOGIN'], message: 'must be off in production: it signs in without a password or a code' });
});
export type NewsroomEnv = z.infer<typeof newsroomEnvSchema>;

export function loadNewsroomEnv(source: Record<string, string | undefined> = process.env): NewsroomEnv {
  refuseForeignSecrets(source, 'newsroom');
  const parsed = newsroomEnvSchema.safeParse(source);
  if (!parsed.success) {
    throw new Error(`Invalid environment: ${parsed.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`).join('; ')}`);
  }
  return parsed.data;
}
