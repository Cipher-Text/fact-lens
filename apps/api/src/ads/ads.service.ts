import { BadRequestException, ConflictException, Inject, Injectable, NotFoundException, UnprocessableEntityException } from '@nestjs/common';
import type { Pool, PoolClient } from 'pg';
import type { AdCampaignInput, AdInput, AdPlacementInput, AdvertiserInput } from '@fact-lens/contracts';
import { AuditService } from '../audit/audit.service';
import type { Actor } from '../common/http';
import { PG_POOL } from '../db/pool';
import { withTransaction } from '../db/transaction';
import { assertAdImageCleared } from './ads-rights';

type Db = Pool | PoolClient;

export interface AdvertiserView {
  id: string; name: string; website: string | null; status: string;
  contactName: string | null; email: string | null; phone: string | null; billingInfo: string | null; version: number;
}
export interface CampaignView {
  id: string; advertiserId: string; name: string; status: string; startAt: string | null; endAt: string | null; budget: number | null; version: number;
}
export interface PlacementView {
  id: string; key: string; name: string; description: string | null; allowedFormats: string[]; version: number;
}
export interface AdView {
  id: string; campaignId: string; placementId: string; title: string; format: string; mediaAssetId: string | null; targetUrl: string;
  openInNewTab: boolean; priority: number; weight: number; deviceTarget: string; locale: string | null; categoryIds: string[];
  active: boolean; version: number;
}

const iso = (d: Date | null) => (d ? d.toISOString() : null);

/**
 * Editors' writes for the advertising module (ADR-070). Every change is one transaction: the row, its category targets,
 * and one audit row with the reason. A change made from an old copy is refused with 409, as for configuration.
 * Advertising never touches news items or their workflow.
 */
@Injectable()
export class AdsService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  // ---- reads -------------------------------------------------------------------------------------------------------

  async listAdvertisers(): Promise<AdvertiserView[]> {
    const { rows } = await this.pool.query(`SELECT id FROM advertiser ORDER BY name`);
    return Promise.all(rows.map((r) => this.getAdvertiser(this.pool, r.id)));
  }

  async listCampaigns(): Promise<CampaignView[]> {
    const { rows } = await this.pool.query(`SELECT id FROM ad_campaign ORDER BY name`);
    return Promise.all(rows.map((r) => this.getCampaign(this.pool, r.id)));
  }

  async listPlacements(): Promise<PlacementView[]> {
    const { rows } = await this.pool.query(`SELECT id FROM ad_placement ORDER BY key`);
    return Promise.all(rows.map((r) => this.getPlacement(this.pool, r.id)));
  }

  async listAds(): Promise<AdView[]> {
    const { rows } = await this.pool.query(`SELECT id FROM ad ORDER BY title`);
    return Promise.all(rows.map((r) => this.getAd(this.pool, r.id)));
  }

  private async getAdvertiser(db: Db, id: string, lock = false): Promise<AdvertiserView> {
    const { rows } = await db.query(
      `SELECT id, name, website, status, contact_name, email, phone, billing_info, version FROM advertiser WHERE id = $1${lock ? ' FOR UPDATE' : ''}`, [id]);
    if (!rows[0]) throw new NotFoundException('Advertiser not found');
    const r = rows[0];
    return { id: r.id, name: r.name, website: r.website, status: r.status, contactName: r.contact_name, email: r.email, phone: r.phone,
      billingInfo: r.billing_info, version: r.version };
  }

  private async getCampaign(db: Db, id: string, lock = false): Promise<CampaignView> {
    const { rows } = await db.query(
      `SELECT id, advertiser_id, name, status, start_at, end_at, budget, version FROM ad_campaign WHERE id = $1${lock ? ' FOR UPDATE' : ''}`, [id]);
    if (!rows[0]) throw new NotFoundException('Campaign not found');
    const r = rows[0];
    return { id: r.id, advertiserId: r.advertiser_id, name: r.name, status: r.status, startAt: iso(r.start_at), endAt: iso(r.end_at),
      budget: r.budget === null ? null : Number(r.budget), version: r.version };
  }

  private async getPlacement(db: Db, id: string, lock = false): Promise<PlacementView> {
    const { rows } = await db.query(
      `SELECT id, key, name, description, allowed_formats, version FROM ad_placement WHERE id = $1${lock ? ' FOR UPDATE' : ''}`, [id]);
    if (!rows[0]) throw new NotFoundException('Placement not found');
    const r = rows[0];
    return { id: r.id, key: r.key, name: r.name, description: r.description, allowedFormats: r.allowed_formats, version: r.version };
  }

  private async getAd(db: Db, id: string, lock = false): Promise<AdView> {
    const { rows } = await db.query(
      `SELECT a.id, a.campaign_id, a.placement_id, a.title, a.format, a.media_asset_id, a.target_url, a.open_in_new_tab, a.priority,
              a.weight, a.device_target, a.locale, a.active, a.version,
              coalesce((SELECT array_agg(t.category_id::text ORDER BY t.category_id) FROM ad_category_target t WHERE t.ad_id = a.id), '{}') AS category_ids
         FROM ad a WHERE a.id = $1${lock ? ' FOR UPDATE OF a' : ''}`, [id]);
    if (!rows[0]) throw new NotFoundException('Ad not found');
    const r = rows[0];
    return { id: r.id, campaignId: r.campaign_id, placementId: r.placement_id, title: r.title, format: r.format,
      mediaAssetId: r.media_asset_id, targetUrl: r.target_url, openInNewTab: r.open_in_new_tab, priority: r.priority, weight: r.weight,
      deviceTarget: r.device_target, locale: r.locale, categoryIds: r.category_ids, active: r.active, version: r.version };
  }

  // ---- writes ------------------------------------------------------------------------------------------------------

  private requireVersion(current: number, expected: number | undefined): void {
    if (expected === undefined) throw new BadRequestException({ message: 'expectedVersion is required to change a record', reason: 'version_required' });
    if (current !== expected) {
      throw new ConflictException({ message: 'The record changed since it was opened. Reload it and try again.', currentVersion: current });
    }
  }

  private async record(db: PoolClient, actor: Actor, action: string, objectType: string, objectId: string, before: unknown, after: unknown, reason: string) {
    await this.audit.record({
      actorType: 'human', actorId: actor.principal.subject, action, objectType, objectId,
      previousState: before === null ? null : JSON.stringify(before), newState: JSON.stringify(after),
      reason, requestId: actor.requestId,
    }, db);
  }

  async createAdvertiser(input: AdvertiserInput, actor: Actor): Promise<AdvertiserView> {
    return withTransaction(this.pool, async (db) => {
      const { rows } = await db.query(
        `INSERT INTO advertiser (name, website, contact_name, email, phone, billing_info, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [input.name, input.website, input.contactName, input.email, input.phone, input.billingInfo, input.status]);
      const after = await this.getAdvertiser(db, rows[0].id);
      await this.record(db, actor, 'advertiser.create', 'advertiser', after.id, null, after, input.reason);
      return after;
    });
  }

  async updateAdvertiser(id: string, input: AdvertiserInput, actor: Actor): Promise<AdvertiserView> {
    return withTransaction(this.pool, async (db) => {
      const before = await this.getAdvertiser(db, id, true);
      this.requireVersion(before.version, input.expectedVersion);
      await db.query(
        `UPDATE advertiser SET name = $2, website = $3, contact_name = $4, email = $5, phone = $6, billing_info = $7, status = $8,
                version = version + 1 WHERE id = $1`,
        [id, input.name, input.website, input.contactName, input.email, input.phone, input.billingInfo, input.status]);
      const after = await this.getAdvertiser(db, id);
      await this.record(db, actor, 'advertiser.update', 'advertiser', id, before, after, input.reason);
      return after;
    });
  }

  async createCampaign(input: AdCampaignInput, actor: Actor): Promise<CampaignView> {
    return withTransaction(this.pool, async (db) => {
      await this.getAdvertiser(db, input.advertiserId).catch(() => {
        throw new UnprocessableEntityException({ message: 'The advertiser does not exist', reason: 'advertiser_missing' });
      });
      const { rows } = await db.query(
        `INSERT INTO ad_campaign (advertiser_id, name, status, start_at, end_at, budget) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
        [input.advertiserId, input.name, input.status, input.startAt, input.endAt, input.budget]);
      const after = await this.getCampaign(db, rows[0].id);
      await this.record(db, actor, 'campaign.create', 'ad_campaign', after.id, null, after, input.reason);
      return after;
    });
  }

  async updateCampaign(id: string, input: AdCampaignInput, actor: Actor): Promise<CampaignView> {
    return withTransaction(this.pool, async (db) => {
      const before = await this.getCampaign(db, id, true);
      this.requireVersion(before.version, input.expectedVersion);
      await this.getAdvertiser(db, input.advertiserId).catch(() => {
        throw new UnprocessableEntityException({ message: 'The advertiser does not exist', reason: 'advertiser_missing' });
      });
      await db.query(
        `UPDATE ad_campaign SET advertiser_id = $2, name = $3, status = $4, start_at = $5, end_at = $6, budget = $7, version = version + 1
          WHERE id = $1`,
        [id, input.advertiserId, input.name, input.status, input.startAt, input.endAt, input.budget]);
      const after = await this.getCampaign(db, id);
      await this.record(db, actor, 'campaign.update', 'ad_campaign', id, before, after, input.reason);
      return after;
    });
  }

  /** The key and the slot never change: the public site asks for a placement by its key. Only the words and formats change. */
  async updatePlacement(id: string, input: AdPlacementInput, actor: Actor): Promise<PlacementView> {
    return withTransaction(this.pool, async (db) => {
      const before = await this.getPlacement(db, id, true);
      this.requireVersion(before.version, input.expectedVersion);
      await db.query(
        `UPDATE ad_placement SET name = $2, description = $3, allowed_formats = $4::text[], version = version + 1 WHERE id = $1`,
        [id, input.name, input.description, input.allowedFormats]);
      const after = await this.getPlacement(db, id);
      await this.record(db, actor, 'placement.update', 'ad_placement', id, before, after, input.reason);
      return after;
    });
  }

  /** An ad is booked only with a live campaign and placement, an image that is cleared for the web, and real categories. */
  private async checkAdReferences(db: PoolClient, input: AdInput, checkImage = true): Promise<void> {
    const campaign = await db.query(`SELECT 1 FROM ad_campaign WHERE id = $1`, [input.campaignId]);
    if (campaign.rowCount === 0) throw new UnprocessableEntityException({ message: 'The campaign does not exist', reason: 'campaign_missing' });
    const placement = await db.query<{ allowed_formats: string[] }>(`SELECT allowed_formats FROM ad_placement WHERE id = $1`, [input.placementId]);
    if (!placement.rows[0]) throw new UnprocessableEntityException({ message: 'The placement does not exist', reason: 'placement_missing' });
    if (!placement.rows[0].allowed_formats.includes(input.format)) {
      throw new UnprocessableEntityException({ message: 'The placement does not take this format', reason: 'format_not_allowed' });
    }
    if (checkImage) await assertAdImageCleared(db, input.mediaAssetId);
    if (input.categoryIds.length > 0) {
      const found = await db.query(`SELECT count(*)::int AS n FROM category WHERE id = ANY ($1::uuid[])`, [input.categoryIds]);
      if (found.rows[0].n !== new Set(input.categoryIds).size) {
        throw new UnprocessableEntityException({ message: 'A category does not exist', reason: 'category_missing' });
      }
    }
  }

  private async writeAdRow(db: PoolClient, adId: string, input: AdInput): Promise<void> {
    await db.query(
      `UPDATE ad SET campaign_id = $2, placement_id = $3, title = $4, format = $5, media_asset_id = $6, target_url = $7,
              open_in_new_tab = $8, priority = $9, weight = $10, device_target = $11, locale = $12, active = $13
        WHERE id = $1`,
      [adId, input.campaignId, input.placementId, input.title, input.format, input.mediaAssetId, input.targetUrl, input.openInNewTab,
        input.priority, input.weight, input.deviceTarget, input.locale, input.active]);
    await db.query(`DELETE FROM ad_category_target WHERE ad_id = $1`, [adId]);
    for (const categoryId of new Set(input.categoryIds)) {
      await db.query(`INSERT INTO ad_category_target (ad_id, category_id) VALUES ($1, $2)`, [adId, categoryId]);
    }
  }

  async createAd(input: AdInput, actor: Actor): Promise<AdView> {
    return withTransaction(this.pool, async (db) => {
      await this.checkAdReferences(db, input);
      const { rows } = await db.query(
        `INSERT INTO ad (campaign_id, placement_id, title, format, media_asset_id, target_url, open_in_new_tab, priority, weight, device_target, locale, active)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING id`,
        [input.campaignId, input.placementId, input.title, input.format, input.mediaAssetId, input.targetUrl, input.openInNewTab,
          input.priority, input.weight, input.deviceTarget, input.locale, input.active]);
      await this.writeAdRow(db, rows[0].id, input);
      const after = await this.getAd(db, rows[0].id);
      await this.record(db, actor, 'ad.create', 'ad', after.id, null, after, input.reason);
      return after;
    });
  }

  async updateAd(id: string, input: AdInput, actor: Actor): Promise<AdView> {
    return withTransaction(this.pool, async (db) => {
      const before = await this.getAd(db, id, true);
      this.requireVersion(before.version, input.expectedVersion);
      // The image must be cleared for an ad that is live or that gets a new image. An ad that stays off may keep an image
      // whose rights have lapsed, so it can always be switched off.
      await this.checkAdReferences(db, input, input.active || input.mediaAssetId !== before.mediaAssetId);
      await this.writeAdRow(db, id, input);
      await db.query(`UPDATE ad SET version = version + 1 WHERE id = $1`, [id]);
      const after = await this.getAd(db, id);
      await this.record(db, actor, 'ad.update', 'ad', id, before, after, input.reason);
      return after;
    });
  }
}
