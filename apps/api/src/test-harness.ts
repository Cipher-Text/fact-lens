import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createApp } from './app';
import { AiController } from './ai/ai.controller';
import { PollsController, PublicPollsController } from './polls/polls.controller';
import { POLL_OPTIONS, PollsService, type PollOptions } from './polls/polls.service';
import { InboxController } from './inbox/inbox.controller';
import { InboxService } from './inbox/inbox.service';
import { GEMINI_OPTIONS, GeminiService, type GeminiOptions } from './ai/gemini.service';
import { AuditService } from './audit/audit.service';
import { AuthGuard } from './auth/auth.guard';
import { AUTH_OPTIONS, AuthService, CAPABILITY_STORE } from './auth/auth.service';
import { AuthorizationService } from './auth/authorization.service';
import { PgCapabilityStore } from './auth/pg-capability-store';
import { combineVerifiers, createTokenVerifier, TOKEN_VERIFIER } from './auth/token-verifier';
import { PG_POOL } from './db/pool';
import { createTestDatabase } from './db/test-db';
import { seedReferenceData } from './seed/seed';
import { MediaController } from './media/media.controller';
import { MEDIA_OPTIONS, MediaService } from './media/media.service';
import { CardsService } from './cards/cards.service';
import { CardsController } from './cards/cards.controller';
import { AdsController } from './ads/ads.controller';
import { AdsService } from './ads/ads.service';
import { AdsPublicController } from './ads/ads-public.controller';
import { ADS_OPTIONS, AdsPublicService } from './ads/ads-public.service';
import { CardRequestsService } from './cards/card-requests.service';
import { MemoryStorage, OBJECT_STORAGE, type ObjectStorage } from './media/storage';
import { ContributorsController } from './contributors/contributors.controller';
import { ReferenceController } from './reference/reference.controller';
import { INTERNAL_TOKEN, InternalController } from './internal/internal.controller';
import { AssignmentsService } from './news/assignments.service';
import { CollabController } from './news/collab.controller';
import { CommentsService } from './news/comments.service';
import { PublicNewsController } from './news/public.controller';
import { SourcesService } from './news/sources.service';
import { NewsController } from './news/news.controller';
import { NewsService } from './news/news.service';
import { SCHEDULE_NOTICE_OPTIONS, ScheduleNoticeService } from './news/schedule-notice.service';
import { LocalesController } from './config/locales.controller';
import { AnalyticsController, PublicAnalyticsController } from './analytics/analytics.controller';
import { AnalyticsService } from './analytics/analytics.service';
import { REDIS_CLIENT, VIEWS_OPTIONS, ViewsService, type ViewsOptions } from './analytics/views.service';
import { Redis } from 'ioredis';
import { SITE_INFO } from './config/site';
import { PublicSiteController } from './config/site.controller';
import { PublicTaxonomyController } from './taxonomy/public-taxonomy.controller';
import { TaxonomyController } from './taxonomy/taxonomy.controller';
import { TaxonomyService } from './taxonomy/taxonomy.service';
import { ReadNextService } from './news/read-next.service';
import { SearchService } from './search/search.service';
import { PublicSearchController } from './search/public-search.controller';
import { TrendingService } from './search/trending.service';
import { SignInController } from './auth/sign-in.controller';
import { SignInService } from './auth/sign-in.service';
import { PasswordResetService } from './auth/password-reset.service';
import { MAILER, type Mailer } from './mail/mailer';
import { AccountsService } from './auth/accounts.service';
import { AccountsController, InvitationsController } from './auth/accounts.controller';
import { OwnPasswordController } from './auth/own-password.controller';
import { OwnMfaController } from './auth/own-mfa.controller';
import { OwnAccountController } from './auth/own-account.controller';
import { OwnAccountService } from './auth/own-account.service';
import { MfaPolicyService } from './auth/mfa-policy.service';
import { SIGNIN_OPTIONS, type SignInOptions } from './auth/sign-in.options';
import { PublicTrendingController, TrendingController } from './search/trending.controller';

const ISSUER = 'https://idp.test/';
const AUDIENCE = 'fact-lens-api';

export interface CallOptions {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  url: string;
  body?: unknown;
  /** Role keys in the token. Defaults to admin. */
  roles?: string[];
  /** Token subject. Defaults to `user-1`. */
  sub?: string;
  mfa?: boolean;
}

/** A real Nest app on a migrated, seeded throwaway database, signing its own test tokens. */
export const TEST_INTERNAL_TOKEN = 'test-internal-token-0123456789abcdef';

/** Pass `storage` to run the app on another store; the default is an in-memory one that tests can inspect. */
export async function startTestApp<S extends ObjectStorage = MemoryStorage>(
  adminUrl: string, opts: { internalToken?: string | null; maxUploadBytes?: number; storage?: S; gemini?: GeminiOptions; polls?: PollOptions; trustProxy?: boolean; redisUrl?: string | null; ownHosts?: string[]; signIn?: SignInOptions | null; mailer?: Mailer | null } = {},
) {
  const storage = (opts.storage ?? new MemoryStorage()) as S;
  // The view counters use a Redis of their own prefix, so tests never meet one another's keys. Without
  // TEST_REDIS_URL there is no Redis, and counting is off (the tests that need it skip themselves).
  const redisUrl = opts.redisUrl === undefined ? process.env.TEST_REDIS_URL ?? null : opts.redisUrl;
  const redis = redisUrl ? new Redis(redisUrl, { maxRetriesPerRequest: 2 }) : null;
  const clock = { at: Date.now() };
  const viewsOptions: ViewsOptions = {
    prefix: `fltest-${Math.random().toString(36).slice(2, 10)}`, hashSecret: 'test-views-secret', ownHosts: opts.ownHosts ?? ['factlens.example'],
    now: () => new Date(clock.at),
  };
  const db = await createTestDatabase(adminUrl);
  await seedReferenceData(db.pool);

  const { publicKey, privateKey } = await generateKeyPair('ES256');
  // The test tokens, and the backend's own tokens when the test app has sign-in configured.
  const verifier = combineVerifiers([
    createTokenVerifier({
      issuer: ISSUER, audience: AUDIENCE, keys: createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), alg: 'ES256' }] }),
    }),
    ...(opts.signIn ? [createTokenVerifier({ issuer: opts.signIn.issuer, audience: opts.signIn.audience, keys: opts.signIn.publicKey })] : []),
  ])!;
  const sign = (roles: string[], sub: string, mfa: boolean) =>
    new SignJWT({ roles, ...(mfa ? { amr: ['pwd', 'mfa'] } : {}) }).setProtectedHeader({ alg: 'ES256' }).setSubject(sub)
      .setIssuer(ISSUER).setAudience(AUDIENCE).setExpirationTime('5m').sign(privateKey);

  @Module({
    controllers: [AdsController, AdsPublicController, CardsController, PublicAnalyticsController, AnalyticsController, PublicSiteController, PollsController, PublicPollsController, InboxController, AiController, NewsController, PublicNewsController, CollabController, InternalController, ReferenceController, ContributorsController, MediaController, TaxonomyController, PublicTaxonomyController, LocalesController, PublicSearchController, TrendingController, PublicTrendingController, SignInController, AccountsController, InvitationsController, OwnPasswordController, OwnMfaController, OwnAccountController],
    providers: [
      { provide: INTERNAL_TOKEN, useValue: opts.internalToken === undefined ? TEST_INTERNAL_TOKEN : opts.internalToken },
      { provide: GEMINI_OPTIONS, useValue: opts.gemini ?? { apiKey: null, model: 'test-model' } }, GeminiService,
      { provide: SITE_INFO, useValue: { social: { links: [{ network: 'x', url: 'https://x.com/factlens' }] }, contact: { email: 'desk@factlens.example', phone: null, address: null } } },
      { provide: REDIS_CLIENT, useValue: redis }, { provide: VIEWS_OPTIONS, useValue: viewsOptions }, ViewsService, AnalyticsService,
      { provide: PG_POOL, useValue: db.pool }, AuditService, AuthService, AuthorizationService,
      NewsService, ScheduleNoticeService, { provide: SCHEDULE_NOTICE_OPTIONS, useValue: { newsroomUrl: 'https://newsroom.test' } }, ReadNextService, SearchService, TrendingService, AdsService, AdsPublicService, { provide: ADS_OPTIONS, useValue: { redirectSecret: 'test-ads-redirect-secret-0123456789' } }, SignInService, PasswordResetService, { provide: MAILER, useValue: opts.mailer ?? null }, AccountsService, OwnAccountService, MfaPolicyService, { provide: SIGNIN_OPTIONS, useValue: opts.signIn ?? null }, TaxonomyService, CommentsService, AssignmentsService, SourcesService, InboxService, PollsService, MediaService, CardsService, CardRequestsService,
      { provide: POLL_OPTIONS, useValue: opts.polls ?? { secret: 'test-poll-secret-0123456789abcdef0123456789' } },
      { provide: OBJECT_STORAGE, useValue: storage },
      { provide: MEDIA_OPTIONS, useValue: { maxBytes: opts.maxUploadBytes ?? 10 * 1024 * 1024 } },
      { provide: TOKEN_VERIFIER, useValue: verifier },
      { provide: CAPABILITY_STORE, useValue: new PgCapabilityStore(db.pool) },
      { provide: AUTH_OPTIONS, useValue: { rolesClaim: 'roles', requireMfa: true } },
      { provide: APP_GUARD, useClass: AuthGuard },
    ],
  })
  class TestAppModule {}

  const app: NestFastifyApplication = await createApp(TestAppModule, 'silent', opts.trustProxy ?? false);
  await app.init();
  await app.getHttpAdapter().getInstance().ready();

  const call = async ({ method, url, body, roles = ['admin'], sub = 'user-1', mfa = true }: CallOptions) => {
    const res = await app.inject({
      method, url, payload: body as object | undefined, headers: { authorization: `Bearer ${await sign(roles, sub, mfa)}` },
    });
    return { status: res.statusCode, body: (res.body ? res.json() : null) as any, headers: res.headers };
  };
  /** Posts the image itself as the body, as the newsroom does. */
  const upload = async (
    body: Buffer, { contentType = 'image/jpeg', filename, roles = ['reporter'], sub = 'user-1', mfa = true }: { contentType?: string; filename?: string; roles?: string[]; sub?: string; mfa?: boolean } = {},
  ) => {
    const res = await app.inject({
      method: 'POST', url: `/media${filename ? `?filename=${encodeURIComponent(filename)}` : ''}`, payload: body,
      headers: { authorization: `Bearer ${await sign(roles, sub, mfa)}`, 'content-type': contentType },
    });
    return { status: res.statusCode, body: (res.body ? res.json() : null) as any, headers: res.headers };
  };
  /** Raw bytes of a newsroom GET (an image), not JSON. */
  const fetchFile = async (url: string, roles = ['reporter']) => {
    const res = await app.inject({ method: 'GET', url, headers: { authorization: `Bearer ${await sign(roles, 'user-1', true)}` } });
    return { status: res.statusCode, bytes: res.rawPayload, headers: res.headers };
  };
  const anonymous = async (method: 'GET' | 'POST', url: string, body?: unknown) => {
    const res = await app.inject({ method, url, payload: body as object | undefined });
    // A bare slug of a news item redirects to its canonical <slug>-<id> (ADR-027). Reads of an item by slug follow
    // that one redirect; the redirects of list filters carry a query string and are left for the tests to see.
    const location = String(res.headers.location ?? '');
    if (method === 'GET' && res.statusCode === 301 && !url.includes('?') && location.startsWith('/public/news/') && !location.includes('?')) {
      return app.inject({ method, url: location });
    }
    return res;
  };

  const views = app.get(ViewsService);
  return {
    db, app, call, anonymous, upload, fetchFile, storage, views, redis, viewsOptions,
    /** Moves the clock the view counters read. */
    setClock: (at: Date) => { clock.at = at.getTime(); },
    token: (roles: string[], sub = 'user-1', mfa = true) => sign(roles, sub, mfa),
    async close() {
      if (redis) {
        try {
          const keys = await redis.keys(`${viewsOptions.prefix}:*`);
          if (keys.length) await redis.del(...keys);
        } catch {
          // A test that takes Redis down on purpose leaves nothing to clean up; the app and database still close.
        }
        redis.disconnect();
      }
      await app.close();
      await db.drop();
    },
  };
}
