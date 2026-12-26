import { randomBytes } from 'node:crypto';
import { BadRequestException, Inject, Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { Pool } from 'pg';
import { AuditService } from '../audit/audit.service';
import { PG_POOL } from '../db/pool';
import { withTransaction } from '../db/transaction';
import { MAILER, type Mailer } from '../mail/mailer';
import { hashPassword, isCommonPassword } from './credentials';
import { SIGNIN_OPTIONS, type SignInOptions } from './sign-in.options';
import { SignInService } from './sign-in.service';
import { hashRefreshToken } from './tokens';

/** A reset link is good for an hour, and one account is sent at most one in two minutes. */
const RESET_MINUTES = 60;
const RESEND_AFTER_SECONDS = 120;
const INVALID = { message: 'This link is no longer valid. Ask for a new one.', reason: 'invalid_reset' };

/**
 * "Forgot password" by email (ADR-063). Asking answers the same way whether or not the address has an account. The
 * link changes the password only: the authenticator app stays, so a taken mailbox alone does not open an account
 * that has one.
 */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger('PasswordReset');
  private readonly sending = new Set<Promise<void>>();

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(SIGNIN_OPTIONS) private readonly options: SignInOptions | null,
    @Inject(MAILER) private readonly mailer: Mailer | null,
    @Inject(SignInService) private readonly signIn: SignInService,
  ) {}

  /** Returns at once. The lookup and the email happen after, so the answer's timing says nothing about the account. */
  async request(email: string, ip: string | null): Promise<void> {
    await this.signIn.limit(ip);
    const { options, mailer } = this;
    if (!options || !mailer) {
      throw new ServiceUnavailableException('Password reset by email is not set up here. Ask an administrator.');
    }
    const work = this.send(email, options, mailer)
      .catch((err: unknown) => this.logger.warn(`A reset email was not sent: ${err instanceof Error ? err.message : 'unknown error'}`))
      .finally(() => this.sending.delete(work));
    this.sending.add(work);
  }

  /** Waits for the emails being sent. Tests use it. */
  async settled(): Promise<void> {
    await Promise.all(this.sending);
  }

  /** Sets the new password from a link. Every sign-in of the account ends and a lock is lifted. */
  async confirm(token: string, password: string, ip: string | null): Promise<void> {
    await this.signIn.limit(ip);
    if (isCommonPassword(password)) throw new BadRequestException({ message: 'Choose a less common password.', reason: 'common_password' });
    const hash = await hashPassword(password);
    await withTransaction(this.pool, async (db) => {
      const { rows } = await db.query<{ user_id: string; password_fingerprint: string; expires_at: Date; used_at: Date | null }>(
        'SELECT user_id, password_fingerprint, expires_at, used_at FROM auth_password_reset WHERE token_hash = $1 FOR UPDATE', [hashRefreshToken(token)]);
      const reset = rows[0];
      if (!reset || reset.used_at || reset.expires_at.getTime() <= Date.now()) throw new BadRequestException(INVALID);
      const user = await db.query<{ status: string; password_hash: string | null }>('SELECT status, password_hash FROM app_user WHERE id = $1 FOR UPDATE', [reset.user_id]);
      const found = user.rows[0];
      if (!found?.password_hash || found.status !== 'active' || hashRefreshToken(found.password_hash) !== reset.password_fingerprint) {
        throw new BadRequestException(INVALID);
      }
      await db.query('UPDATE app_user SET password_hash = $2, failed_sign_ins = 0, locked_until = NULL WHERE id = $1', [reset.user_id, hash]);
      await db.query('UPDATE auth_password_reset SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [reset.user_id]);
      await db.query('UPDATE auth_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [reset.user_id]);
      await this.audit.record({ actorType: 'human', actorId: reset.user_id, action: 'account.password_reset', objectType: 'account', objectId: reset.user_id }, db);
    });
  }

  private async send(email: string, options: SignInOptions, mailer: Mailer): Promise<void> {
    const token = randomBytes(32).toString('base64url');
    const to = await withTransaction(this.pool, async (db) => {
      // The row lock makes two requests at once take turns, so the second sees the first one's link.
      const { rows } = await db.query<{ id: string; email: string; password_hash: string }>(
        `SELECT id, email, password_hash FROM app_user
          WHERE lower(email) = lower($1) AND status = 'active' AND password_hash IS NOT NULL FOR UPDATE`, [email]);
      const user = rows[0];
      if (!user) return null;
      const recent = await db.query(
        'SELECT 1 FROM auth_password_reset WHERE user_id = $1 AND created_at > now() - make_interval(secs => $2)', [user.id, RESEND_AFTER_SECONDS]);
      if (recent.rows[0]) return null;
      await db.query('UPDATE auth_password_reset SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [user.id]);
      await db.query(
        `INSERT INTO auth_password_reset (token_hash, user_id, password_fingerprint, expires_at)
         VALUES ($1, $2, $3, now() + make_interval(mins => $4))`,
        [hashRefreshToken(token), user.id, hashRefreshToken(user.password_hash), RESET_MINUTES]);
      await this.audit.record({ actorType: 'system', action: 'account.password_reset_requested', objectType: 'account', objectId: user.id }, db);
      return user.email;
    });
    if (!to) return;
    const link = `${options.newsroomUrl.replace(/\/+$/, '')}/sign-in/reset#token=${token}`;
    await mailer.send({
      to,
      subject: 'Reset your Fact Lens newsroom password',
      text: `Someone asked to reset the password of your Fact Lens newsroom account.\n\nChoose a new password here:\n${link}\n\nThe link works once, for ${RESET_MINUTES} minutes. If you did not ask, ignore this message: your password stays as it is.\n`,
    });
  }
}
