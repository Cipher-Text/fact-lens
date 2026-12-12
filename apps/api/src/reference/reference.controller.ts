import { Controller, Get, Inject, Query } from '@nestjs/common';
import {
  editorialCapabilities, type Category, type Contributor, type Desk, type Locale,
} from '@fact-lens/contracts';
import type { Pool } from 'pg';
import { z } from 'zod';
import { RequireAnyCapability, RequireCapability } from '../auth/decorators';
import { parse } from '../common/http';
import { PG_POOL } from '../db/pool';

/** Reference data the newsroom needs to fill in forms. Newsroom-only; none of it is a public read model. */
@Controller()
export class ReferenceController {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
  ) {}

  @Get('reference/desks')
  @RequireAnyCapability(...editorialCapabilities)
  async desks(): Promise<Desk[]> {
    const { rows } = await this.pool.query('SELECT id, key, name, active FROM desk WHERE active ORDER BY name');
    return rows;
  }

  /**
   * Display names for staff account ids, so the newsroom can show "Rima Akter" instead of a UUID. Only the name is
   * returned (no email, roles or status). Ids that are not accounts of this backend are simply left out.
   */
  @Get('reference/staff-names')
  @RequireAnyCapability(...editorialCapabilities)
  async staffNames(@Query('ids') ids?: string): Promise<Record<string, string>> {
    const list = parse(z.array(z.string().uuid()).max(100), (ids ?? '').split(',').map((x) => x.trim()).filter(Boolean));
    if (list.length === 0) return {};
    const { rows } = await this.pool.query<{ id: string; display_name: string }>('SELECT id, display_name FROM app_user WHERE id = ANY($1::uuid[])', [list]);
    return Object.fromEntries(rows.map((r) => [r.id, r.display_name]));
  }

  @Get('reference/locales')
  @RequireAnyCapability(...editorialCapabilities)
  async locales(): Promise<Locale[]> {
    const { rows } = await this.pool.query('SELECT code, display_name, direction, active FROM locale WHERE active ORDER BY code');
    return rows.map((r) => ({ code: r.code, displayName: r.display_name, direction: r.direction, active: r.active }));
  }

  @Get('reference/categories')
  @RequireAnyCapability(...editorialCapabilities)
  async categories(): Promise<Category[]> {
    const { rows } = await this.pool.query(
      `SELECT c.id, c.key, c.parent_id, c.show_in_menu, c.position, c.status,
              COALESCE(jsonb_agg(jsonb_build_object('locale', l.locale, 'name', l.name, 'slug', l.slug, 'description', l.description, 'aliases', l.aliases) ORDER BY l.locale)
                       FILTER (WHERE l.locale IS NOT NULL), '[]'::jsonb) AS labels
         FROM category c LEFT JOIN category_label l ON l.category_id = c.id
        WHERE c.status = 'active' GROUP BY c.id ORDER BY c.position, c.key`,
    );
    return rows.map((r) => ({ id: r.id, key: r.key, parentId: r.parent_id, showInMenu: r.show_in_menu, position: r.position, status: r.status, labels: r.labels }));
  }

  @Get('contributors')
  @RequireAnyCapability(...editorialCapabilities)
  async contributors(@Query('query') query: unknown): Promise<Contributor[]> {
    const q = parse(z.string().trim().max(100).optional(), query);
    const { rows } = await this.pool.query(
      `SELECT id, kind, display_name, bio FROM contributor
        WHERE $1::text IS NULL OR display_name ILIKE '%' || replace(replace(replace($1, '\\', '\\\\'), '%', '\\%'), '_', '\\_') || '%'
        ORDER BY display_name LIMIT 50`,
      [q || null],
    );
    return rows.map((r) => ({ id: r.id, kind: r.kind, displayName: r.display_name, bio: r.bio }));
  }
}
