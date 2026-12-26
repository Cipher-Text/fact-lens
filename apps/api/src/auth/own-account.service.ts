import { ConflictException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { AccountActivity, OwnSession, Profile, ProfileUpdate } from '@fact-lens/contracts';
import type { Pool } from 'pg';
import { AuditService } from '../audit/audit.service';
import { withTransaction } from '../db/transaction';
import { PG_POOL } from '../db/pool';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Audit actions that belong on a person's own activity list, and how the newsroom words them is up to it. */
const ACTIVITY_ACTIONS = [
  'auth.sign_in', 'auth.sign_out', 'auth.sign_in_failed', 'auth.locked', 'auth.refresh_reuse', 'auth.session_revoked',
  'account.invitation_accepted', 'account.password_changed', 'account.password_set', 'account.password_reset_requested', 'account.password_reset', 'account.password_change_failed', 'account.profile_changed',
  'account.mfa_enabled', 'account.mfa_confirmed', 'account.mfa_disabled', 'account.mfa_disable_failed', 'account.mfa_reset',
  'account.recovery_codes_regenerated', 'account.recovery_codes_renewed', 'account.recovery_codes_failed',
  'account.roles', 'account.enabled', 'account.disabled',
];

/** What the signed-in person may see and do about their own account: profile, sign-ins and recent activity. */
@Injectable()
export class OwnAccountService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(AuditService) private readonly audit: AuditService,
  ) {}

  /** The record of an account of this backend. A person who signs in elsewhere (an external identity) has none here. */
  private async requireAccount(subject: string) {
    if (!UUID.test(subject)) throw new NotFoundException('This account is not managed here');
    return subject;
  }

  async profile(subject: string, roles: string[], capabilities: string[]): Promise<Profile> {
    await this.requireAccount(subject);
    const { rows } = await this.pool.query<{ display_name: string; email: string; created_at: Date; last_sign_in_at: Date | null }>(
      'SELECT display_name, email, created_at, last_sign_in_at FROM app_user WHERE id = $1', [subject]);
    if (!rows[0]) throw new NotFoundException('This account is not managed here');
    return {
      displayName: rows[0].display_name, email: rows[0].email, roles, capabilities,
      createdAt: rows[0].created_at.toISOString(), lastSignInAt: rows[0].last_sign_in_at ? rows[0].last_sign_in_at.toISOString() : null,
    };
  }

  /** Changes only the name. Sign-ins stay: nothing about who may sign in changed. */
  async updateProfile(subject: string, input: ProfileUpdate, requestId: string | null): Promise<{ displayName: string }> {
    await this.requireAccount(subject);
    return withTransaction(this.pool, async (db) => {
      const before = await db.query<{ display_name: string }>('SELECT display_name FROM app_user WHERE id = $1 FOR UPDATE', [subject]);
      if (!before.rows[0]) throw new NotFoundException('This account is not managed here');
      if (before.rows[0].display_name === input.displayName) return { displayName: input.displayName };
      await db.query('UPDATE app_user SET display_name = $2, updated_at = now() WHERE id = $1', [subject, input.displayName]);
      await this.audit.record({
        actorType: 'human', actorId: subject, action: 'account.profile_changed', objectType: 'account', objectId: subject, requestId,
        previousState: before.rows[0].display_name, newState: input.displayName,
      }, db);
      return { displayName: input.displayName };
    });
  }

  /** The person's sign-ins that are still running, newest first. `current` is the one this request came from. */
  async sessions(subject: string, currentSessionId: string | null): Promise<OwnSession[]> {
    await this.requireAccount(subject);
    const { rows } = await this.pool.query<{ id: string; created_at: Date; last_used_at: Date; expires_at: Date; device: string | null; second_factor: boolean }>(
      `SELECT id, created_at, last_used_at, expires_at, device, second_factor FROM auth_session
        WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > now() ORDER BY last_used_at DESC LIMIT 50`, [subject]);
    return rows.map((r) => ({
      id: r.id, createdAt: r.created_at.toISOString(), lastUsedAt: r.last_used_at.toISOString(), expiresAt: r.expires_at.toISOString(),
      device: r.device, secondFactor: r.second_factor, current: r.id === currentSessionId,
    }));
  }

  /** Ends one of the person's other sign-ins. The one in use is ended by signing out, so a stray click cannot lock the person out. */
  async revokeSession(subject: string, sessionId: string, currentSessionId: string | null, requestId: string | null): Promise<void> {
    await this.requireAccount(subject);
    if (sessionId === currentSessionId) throw new ConflictException({ message: 'This is the sign-in you are using. Sign out to end it.', reason: 'current_session' });
    await withTransaction(this.pool, async (db) => {
      const { rowCount } = await db.query(
        'UPDATE auth_session SET revoked_at = now() WHERE id = $1 AND user_id = $2 AND revoked_at IS NULL', [sessionId, subject]);
      if (!rowCount) throw new NotFoundException('That sign-in is not active');
      await this.audit.record({
        actorType: 'human', actorId: subject, action: 'auth.session_revoked', objectType: 'account', objectId: subject, requestId, metadata: { sessionId },
      }, db);
    });
  }

  /** Ends every other sign-in of the person and keeps this one. Returns how many ended. */
  async revokeOtherSessions(subject: string, currentSessionId: string | null, requestId: string | null): Promise<number> {
    await this.requireAccount(subject);
    return withTransaction(this.pool, async (db) => {
      const { rowCount } = await db.query(
        `UPDATE auth_session SET revoked_at = now()
          WHERE user_id = $1 AND revoked_at IS NULL AND expires_at > now() AND ($2::uuid IS NULL OR id <> $2::uuid)`, [subject, currentSessionId]);
      const n = rowCount ?? 0;
      if (n > 0) {
        await this.audit.record({
          actorType: 'human', actorId: subject, action: 'auth.session_revoked', objectType: 'account', objectId: subject, requestId, metadata: { others: n },
        }, db);
      }
      return n;
    });
  }

  /**
   * The last things that happened on the account: sign-ins, failures, lock-outs and changes made to it. The detail is
   * a short word chosen here (a reason, a count), never an address or the raw audit metadata.
   */
  async activity(subject: string, limit = 25): Promise<AccountActivity[]> {
    await this.requireAccount(subject);
    const { rows } = await this.pool.query<{ occurred_at: Date; action: string; actor_id: string | null; metadata: Record<string, unknown> }>(
      `SELECT occurred_at, action, actor_id, metadata FROM audit_event
        WHERE object_type = 'account' AND object_id = $1 AND action = ANY($2::text[])
        ORDER BY occurred_at DESC, id DESC LIMIT $3`, [subject, ACTIVITY_ACTIONS, limit]);
    return rows.map((r) => {
      const reason = typeof r.metadata.reason === 'string' ? r.metadata.reason : null;
      const others = typeof r.metadata.others === 'number' ? `${r.metadata.others} other sign-in${r.metadata.others === 1 ? '' : 's'}` : null;
      const withoutCode = r.action === 'auth.sign_in' && r.metadata.secondFactor === false ? 'password only' : null;
      return { at: r.occurred_at.toISOString(), action: r.action, bySelf: r.actor_id === subject, detail: reason ?? others ?? withoutCode };
    });
  }
}
