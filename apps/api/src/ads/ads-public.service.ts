import { createHash } from 'node:crypto';
import { HttpException, HttpStatus, Inject, Injectable, ServiceUnavailableException } from '@nestjs/common';
import type { Redis } from 'ioredis';
import type { Pool } from 'pg';
import { parseConfigValue, redirectTtlMinutesSchema, type AdSelection } from '@fact-lens/contracts';
import { REDIS_CLIENT, VIEWS_OPTIONS, type ViewsOptions } from '../analytics/views.service';
import { countInWindow, RateLimitUnavailableError } from '../common/rate-limit';
import { PG_POOL } from '../db/pool';
import { chooseAd, type AdCandidate, type SelectionContext } from './ad-selection';
import { signClick, verifyClick } from './ads-redirect';

/** The ads settings from the environment: the secret that signs click links (ADR-070). Null means no link can be made. */
export const ADS_OPTIONS = Symbol('ADS_OPTIONS');
export interface AdsOptions {
  redirectSecret: string | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_TTL_MINUTES = 1440;
const DEFAULT_CLICK_LIMIT = { limit: 30, windowSeconds: 60 };

/**
 * The reader's side of advertising: choose the ad for a placement, and send a reader who clicked to its target.
 * Only live ads count: an active ad in an active campaign inside its dates. Nothing about the reader is stored.
 */
@Injectable()
export class AdsPublicService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(REDIS_CLIENT) private readonly redis: Redis | null,
    @Inject(VIEWS_OPTIONS) private readonly redisKeys: ViewsOptions,
    @Inject(ADS_OPTIONS) private readonly options: AdsOptions,
  ) {}

  private async flagOn(key: string): Promise<boolean> {
    const { rows } = await this.pool.query<{ enabled: boolean }>(`SELECT enabled FROM feature_flag WHERE key = $1`, [key]);
    return rows[0]?.enabled === true;
  }

  private async ttlMinutes(): Promise<number> {
    const { rows } = await this.pool.query<{ value: unknown }>(
      `SELECT value FROM configuration WHERE key = 'ads.redirect_ttl_minutes' AND scope = 'global'`);
    if (!rows[0]) return DEFAULT_TTL_MINUTES;
    const parsed = redirectTtlMinutesSchema.safeParse(parseConfigValue('ads.redirect_ttl_minutes', rows[0].value));
    return parsed.success ? parsed.data : DEFAULT_TTL_MINUTES;
  }

  /**
   * The section the page is about, as an id. The site knows a section by its key (`geopolitics`), the ad targets by id,
   * so either is accepted. One that does not exist is no section, which matches only ads that do not target one.
   */
  private async categoryIdOf(value: string | null): Promise<string | null> {
    if (!value) return null;
    const { rows } = await this.pool.query<{ id: string }>(
      UUID.test(value) ? 'SELECT id FROM category WHERE id = $1::uuid' : 'SELECT id FROM category WHERE key = $1', [value]);
    return rows[0]?.id ?? null;
  }

  /** One ad for the placement, or `{ ad: null }`. The site then shows its placeholder, as it does today. */
  async select(placementKey: string, ctx: SelectionContext): Promise<AdSelection> {
    if (!(await this.flagOn('ads.serving'))) return { ad: null };
    const secret = this.options.redirectSecret;
    if (!secret) return { ad: null };

    const { rows } = await this.pool.query(
      `SELECT a.id, a.media_asset_id, a.title, a.open_in_new_tab, a.weight, a.priority, a.device_target, a.locale,
              coalesce((SELECT array_agg(t.category_id::text) FROM ad_category_target t WHERE t.ad_id = a.id), '{}') AS category_ids
         FROM ad a
         JOIN ad_campaign c ON c.id = a.campaign_id
         JOIN advertiser v ON v.id = c.advertiser_id AND v.status = 'active'
         JOIN ad_placement p ON p.id = a.placement_id
         JOIN media_asset m ON m.id = a.media_asset_id
        WHERE p.key = $1 AND a.active AND c.status = 'active'
          AND (c.start_at IS NULL OR c.start_at <= now()) AND (c.end_at IS NULL OR c.end_at > now())
          -- An image readers cannot be given (rights lapsed, no longer cleared for the web) is a broken picture, so the slot shows its placeholder instead.
          AND m.processing_state = 'ready' AND 'web' = ANY (m.permitted_channels)
          AND (m.rights_expires_at IS NULL OR m.rights_expires_at > now())`,
      [placementKey],
    );
    const candidates: AdCandidate[] = rows.map((r) => ({
      id: r.id, mediaAssetId: r.media_asset_id, title: r.title, openInNewTab: r.open_in_new_tab, weight: r.weight, priority: r.priority,
      deviceTarget: r.device_target, locale: r.locale, categoryIds: r.category_ids,
    }));
    const chosen = chooseAd(candidates, { ...ctx, categoryId: await this.categoryIdOf(ctx.categoryId) });
    if (!chosen) return { ad: null };

    const ttl = await this.ttlMinutes();
    const token = signClick(chosen.id, Date.now() + ttl * 60_000, secret);
    return {
      ad: {
        id: chosen.id,
        title: chosen.title,
        // The widest copy: a banner is up to 970 pixels across, and the 800-pixel "card" copy would be stretched.
        imageUrl: `/public/media/${chosen.mediaAssetId}/hero`,
        clickUrl: `/api/ads/go?t=${encodeURIComponent(token)}`,
        openInNewTab: chosen.openInNewTab,
      },
    };
  }

  /** Counts every click attempt from an address, including refused ones, so guessing tokens is limited (ADR-058). */
  private async underClickLimit(address: string): Promise<void> {
    if (!this.redis) throw new ServiceUnavailableException('Ad links are temporarily unavailable. Try again shortly.');
    const { rows } = await this.pool.query<{ value: unknown }>(
      `SELECT value FROM configuration WHERE key = 'rate_limit.ad_redirect' AND scope = 'global'`);
    const set = rows[0]
      ? (parseConfigValue('rate_limit.ad_redirect', rows[0].value) as { limit: number; windowSeconds: number })
      : DEFAULT_CLICK_LIMIT;
    const slot = Math.floor(Date.now() / 1000 / set.windowSeconds);
    const hash = createHash('sha256').update(address).digest('hex');
    let count: number;
    try {
      count = await countInWindow(this.redis, `${this.redisKeys.prefix}:rl:ad_redirect:${slot}:${hash}`, set.windowSeconds);
    } catch (err) {
      if (!(err instanceof RateLimitUnavailableError)) throw err;
      throw new ServiceUnavailableException('Ad links are temporarily unavailable. Try again shortly.');
    }
    if (count > set.limit) throw new HttpException('Too many clicks. Try again shortly.', HttpStatus.TOO_MANY_REQUESTS);
  }

  /**
   * The target for a valid, unexpired link to a live ad, or null. The address comes from the database at the click,
   * never from the token. Returns null for every refusal that should look like a missing page.
   */
  async target(token: string, address: string): Promise<string | null> {
    const secret = this.options.redirectSecret;
    if (!secret) return null;
    if (!(await this.flagOn('ads.redirect'))) return null;
    await this.underClickLimit(address);
    const adId = verifyClick(token, secret, Date.now());
    if (!adId) return null;
    const { rows } = await this.pool.query<{ target_url: string }>(
      `SELECT a.target_url FROM ad a JOIN ad_campaign c ON c.id = a.campaign_id
         JOIN advertiser v ON v.id = c.advertiser_id AND v.status = 'active'
        WHERE a.id = $1 AND a.active AND c.status = 'active'
          AND (c.start_at IS NULL OR c.start_at <= now()) AND (c.end_at IS NULL OR c.end_at > now())`,
      [adId],
    );
    return rows[0]?.target_url ?? null;
  }
}
