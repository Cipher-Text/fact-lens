import { Inject, Injectable } from '@nestjs/common';
import { mfaPolicySchema, type MfaPolicy } from '@fact-lens/contracts';
import type { Pool, PoolClient } from 'pg';
import { AuditService } from '../audit/audit.service';
import type { Actor } from '../common/http';
import { PG_POOL } from '../db/pool';
import { withTransaction } from '../db/transaction';

type Db = Pool | PoolClient;

const KEY = 'auth.mfa_policy';

/**
 * Whether the authenticator app is required for everyone or each person chooses (docs/plans/account-mfa-options.md).
 * It is stored as the configuration row `auth.mfa_policy`, but it is not one of the generic configuration keys: only
 * this service writes it, from the accounts endpoints, which need `user.manage`. A missing or unreadable row means
 * `required`, so a bad edit can only make sign-in stricter.
 */
@Injectable()
export class MfaPolicyService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  async get(db: Db = this.pool): Promise<MfaPolicy> {
    const { rows } = await db.query<{ value: unknown }>(`SELECT value FROM configuration WHERE key = $1 AND scope = 'global'`, [KEY]);
    const value = rows[0]?.value;
    const parsed = mfaPolicySchema.safeParse(typeof value === 'object' && value !== null ? (value as { policy?: unknown }).policy : undefined);
    return parsed.success ? parsed.data : 'required';
  }

  /** Changes the policy and audits it in the same transaction. Returns the policy now in force. */
  async set(policy: MfaPolicy, actor: Actor): Promise<MfaPolicy> {
    return withTransaction(this.pool, async (db) => {
      const before = await this.get(db);
      await db.query(
        `INSERT INTO configuration (key, scope, value, updated_by) VALUES ($1, 'global', $2::jsonb, $3)
         ON CONFLICT (key, scope) DO UPDATE SET value = EXCLUDED.value, version = configuration.version + 1, updated_by = EXCLUDED.updated_by, updated_at = now()`,
        [KEY, JSON.stringify({ policy }), actor.principal.subject]);
      await this.audit.record({
        actorType: 'human', actorId: actor.principal.subject, action: 'auth.policy_changed', objectType: 'configuration', objectId: KEY,
        requestId: actor.requestId, metadata: { from: before, to: policy },
      }, db);
      return policy;
    });
  }
}
