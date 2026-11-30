import {
  BadRequestException, Body, ConflictException, Controller, Get, Inject, NotFoundException, Param, Put, Req,
} from '@nestjs/common';
import {
  configurationSchema, configurationUpdateSchema, configValueSchema, isEditableConfigKey, type Configuration, type Principal,
} from '@fact-lens/contracts';
import type { Pool } from 'pg';
import type { FastifyRequest } from 'fastify';
import { AuditService } from '../audit/audit.service';
import { CurrentPrincipal, RequireCapability } from '../auth/decorators';
import { PG_POOL } from '../db/pool';
import { withTransaction } from '../db/transaction';

interface ValueRow { key: string; scope: string; value: unknown; version: number; updated_at: Date }

const toConfiguration = (r: ValueRow): Configuration => configurationSchema.parse({
  key: r.key, scope: r.scope, value: r.value, version: r.version, updatedAt: r.updated_at.toISOString(),
});

/** The stored value in the shape its schema writes, so a value that only differs in key order is not a change. */
function normalised(key: string, value: unknown): string {
  const parsed = configValueSchema(key)?.safeParse(value);
  return JSON.stringify(parsed?.success ? parsed.data : value);
}

/**
 * Editors change the rate limits and the AI budgets from the newsroom (docs/21 tier 3, runtime-configuration plan).
 * A change is one transaction: the value is checked against its schema, the version moves on, and an audit row
 * records the old and new value and the reason. The readers of these values query them on each request, so a
 * change applies on the next request and nothing needs clearing.
 */
@Controller('config/values')
@RequireCapability('config.manage')
export class ConfigValuesController {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  @Get()
  async list(): Promise<Configuration[]> {
    const { rows } = await this.pool.query<ValueRow>(
      `SELECT key, scope, value, version, updated_at FROM configuration
        WHERE scope = 'global' AND (key LIKE 'rate_limit.%' OR key LIKE 'ai.use_case.%')
        ORDER BY key`,
    );
    return rows.filter((r) => isEditableConfigKey(r.key)).map(toConfiguration);
  }

  @Put(':key')
  async update(
    @Param('key') key: string,
    @Body() body: unknown,
    @CurrentPrincipal() principal: Principal,
    @Req() request: FastifyRequest,
  ): Promise<Configuration> {
    if (!isEditableConfigKey(key)) throw new NotFoundException('Unknown configuration key');
    const parsed = configurationUpdateSchema.safeParse(body);
    if (!parsed.success) throw new BadRequestException({ message: 'Invalid request body', issues: parsed.error.issues });

    const checked = configValueSchema(key)!.safeParse(parsed.data.value);
    if (!checked.success) throw new BadRequestException({ message: 'Invalid value', issues: checked.error.issues });
    const next = checked.data;

    return withTransaction(this.pool, async (db) => {
      const current = await db.query<ValueRow>(
        `SELECT key, scope, value, version, updated_at FROM configuration
          WHERE key = $1 AND scope = 'global' FOR UPDATE`,
        [key],
      );
      const before = current.rows[0];
      if (!before) throw new NotFoundException('Unknown configuration key');
      if (before.version !== parsed.data.expectedVersion) {
        throw new ConflictException({
          message: 'The value changed since it was opened. Reload it and try again.',
          currentVersion: before.version,
        });
      }

      const previous = normalised(key, before.value);
      const proposed = JSON.stringify(next);
      if (previous === proposed) return toConfiguration(before);

      const updated = await db.query<ValueRow>(
        `UPDATE configuration SET value = $3::jsonb, version = version + 1, updated_by = $4, updated_at = now()
          WHERE key = $1 AND scope = $2
          RETURNING key, scope, value, version, updated_at`,
        [key, 'global', proposed, principal.subject],
      );
      await this.audit.record(
        {
          actorType: 'human', actorId: principal.subject, action: 'configuration.update',
          objectType: 'configuration', objectId: key,
          previousState: previous, newState: proposed,
          reason: parsed.data.reason, requestId: String(request.id),
        },
        db,
      );
      return toConfiguration(updated.rows[0]!);
    });
  }
}
