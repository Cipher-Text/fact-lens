import type { Pool, PoolClient } from 'pg';
import { LOCK_AFTER_FAILURES, LOCK_SECONDS } from './sign-in.options';

/** Whether an account is locked now, from its `locked_until`. */
export const isLocked = (lockedUntil: Date | null): boolean => lockedUntil !== null && lockedUntil.getTime() > Date.now();

/**
 * Counts one failed proof of identity (a wrong password, code or recovery code) against an account. The fifth in a row
 * locks it for 15 minutes and starts the count again. Every step that takes a secret from a person uses this, so a
 * guess cannot be made through a step that does not count.
 */
export async function registerFailure(db: Pool | PoolClient, userId: string): Promise<{ locked: boolean }> {
  const { rows } = await db.query<{ failed_sign_ins: number }>(
    'UPDATE app_user SET failed_sign_ins = failed_sign_ins + 1 WHERE id = $1 RETURNING failed_sign_ins', [userId]);
  const locked = (rows[0]?.failed_sign_ins ?? 0) >= LOCK_AFTER_FAILURES;
  if (locked) {
    await db.query('UPDATE app_user SET failed_sign_ins = 0, locked_until = now() + make_interval(secs => $2) WHERE id = $1', [userId, LOCK_SECONDS]);
  }
  return { locked };
}
