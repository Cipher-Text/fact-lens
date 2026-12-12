import { createHash } from 'node:crypto';
import { HttpException, Inject, Injectable, NotFoundException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { loginRateLimitSchema, type DevAccount, type SignInResult, type SignedIn } from '@fact-lens/contracts';
import { jwtVerify, SignJWT } from 'jose';
import type { Redis } from 'ioredis';
import type { Pool, PoolClient } from 'pg';
import { countInWindow, RateLimitUnavailableError } from '../common/rate-limit';
import { AuditService } from '../audit/audit.service';
import { REDIS_CLIENT, VIEWS_OPTIONS, type ViewsOptions } from '../analytics/views.service';
import { PG_POOL } from '../db/pool';
import { withTransaction } from '../db/transaction';
import { verifyAgainstDummy, verifyPassword } from './credentials';
import { isLocked, registerFailure } from './lockout';
import { MfaPolicyService } from './mfa-policy.service';
import {
  ATTEMPTS_PER_MINUTE, CHALLENGE_SECONDS, DEV_ACCOUNT_DOMAIN, sessionSecondsOf, SIGNIN_OPTIONS, type SignInOptions,
} from './sign-in.options';
import { decryptSecret } from './tokens';
import { hashRefreshToken, issueAccessToken, newRefreshToken } from './tokens';
import { verifyCode } from './totp';

/** The browser's description of itself, trimmed and cut to what the column holds. Control characters are dropped: it is shown to the person later. */
export const cleanDevice = (value: string | null | undefined): string | null => {
  const text = (value ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200);
  return text === '' ? null : text;
};

const BAD_SIGN_IN = 'Email or password is incorrect.';
const BAD_CODE = 'The code is not correct.';
const SIGN_IN_AGAIN = 'Sign in again.';

/** What the controller sends back: the body, and the refresh token for the cookie when the sign-in is complete. */
export interface Issued<T> {
  body: T;
  refreshToken?: string;
  sessionEndsAt?: number;
}

/**
 * Sign-in inside the backend (ADR-046, docs/plans/auth-in-app.md, step A4): the password step, the code step, recovery
 * codes, refresh with reuse detection, sign-out, lockout after five failures and a limit per address. Every outcome is
 * audited in the same transaction as the change it records.
 */
@Injectable()
export class SignInService {
  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(REDIS_CLIENT) private readonly redis: Redis | null,
    @Inject(VIEWS_OPTIONS) private readonly views: ViewsOptions,
    @Inject(SIGNIN_OPTIONS) private readonly options: SignInOptions | null,
    @Inject(MfaPolicyService) private readonly policy: MfaPolicyService,
  ) {}

  /** The password step. Returns a code challenge when the password is right; never says which part was wrong. */
  async signIn(email: string, password: string, ip: string | null, device: string | null = null): Promise<Issued<SignInResult>> {
    const opts = this.configured();
    await this.limit(ip);
    const { rows } = await this.pool.query<{
      id: string; status: string; password_hash: string | null; failed_sign_ins: number; locked_until: Date | null;
    }>('SELECT id, status, password_hash, failed_sign_ins, locked_until FROM app_user WHERE lower(email) = lower($1)', [email]);
    const user = rows[0];
    if (!user || !user.password_hash || user.status !== 'active') {
      await verifyAgainstDummy(password);
      await this.auditAnonymous('auth.sign_in_failed', { reason: user ? 'not_active' : 'unknown_account' }, ip);
      throw new UnauthorizedException(BAD_SIGN_IN);
    }
    if (isLocked(user.locked_until)) {
      await verifyPassword(password, user.password_hash);
      await this.audit.record({ actorType: 'system', action: 'auth.sign_in_failed', objectType: 'account', objectId: user.id, metadata: { reason: 'locked' } });
      throw new UnauthorizedException(BAD_SIGN_IN);
    }
    if (!(await verifyPassword(password, user.password_hash))) {
      await this.failed(user.id, 'password');
      throw new UnauthorizedException(BAD_SIGN_IN);
    }
    const factor = await this.pool.query<{ confirmed_at: Date | null }>('SELECT confirmed_at FROM mfa_factor WHERE user_id = $1', [user.id]);
    if (!factor.rows[0]?.confirmed_at) {
      // Without an authenticator app a person signs in with the password alone only when the policy lets people choose.
      // The session then says it checked no second factor, so privileged actions stay closed to it.
      if ((await this.policy.get()) === 'optional') return this.complete(user.id, ip, false, async () => true, device);
      await this.audit.record({ actorType: 'system', action: 'auth.sign_in_failed', objectType: 'account', objectId: user.id, metadata: { reason: 'mfa_not_set_up' } });
      throw new UnauthorizedException(BAD_SIGN_IN);
    }
    await this.pool.query('UPDATE app_user SET failed_sign_ins = 0 WHERE id = $1', [user.id]);
    const challenge = await new SignJWT({ purpose: 'mfa' })
      .setProtectedHeader({ alg: 'ES256' })
      .setIssuer(opts.issuer)
      .setAudience(`${opts.audience}:mfa`)
      .setSubject(user.id)
      .setIssuedAt()
      .setExpirationTime(`${CHALLENGE_SECONDS}s`)
      .sign(opts.privateKey);
    return { body: { status: 'mfa_required', challengeToken: challenge, expiresAt: new Date(Date.now() + CHALLENGE_SECONDS * 1000).toISOString() } };
  }

  /** The code step: a six-digit authenticator code. The code's time step is recorded, so it works once. */
  async verifyAuthenticatorCode(challengeToken: string, code: string, ip: string | null, device: string | null = null): Promise<Issued<SignedIn>> {
    const opts = this.configured();
    await this.limit(ip);
    const userId = await this.challengeSubject(challengeToken);
    const { rows } = await this.pool.query<{ secret_encrypted: Buffer; last_used_step: string | null; status: string; locked_until: Date | null }>(
      `SELECT f.secret_encrypted, f.last_used_step, u.status, u.locked_until
         FROM mfa_factor f JOIN app_user u ON u.id = f.user_id WHERE f.user_id = $1 AND f.confirmed_at IS NOT NULL`, [userId]);
    const row = rows[0];
    if (!row || row.status !== 'active') throw new UnauthorizedException(SIGN_IN_AGAIN);
    // A locked account takes no more guesses, from the code step either: the lock is on the account, not on the password.
    if (isLocked(row.locked_until)) {
      await this.audit.record({ actorType: 'system', action: 'auth.sign_in_failed', objectType: 'account', objectId: userId, metadata: { reason: 'locked' } });
      throw new UnauthorizedException(BAD_CODE);
    }
    const secret = decryptSecret(row.secret_encrypted, opts.encryptionKey).toString('utf8');
    const lastStep = row.last_used_step === null ? null : Number(row.last_used_step);
    const step = verifyCode(secret, code, Math.floor(Date.now() / 1000), lastStep);
    if (step === null) {
      await this.failed(userId, 'code');
      throw new UnauthorizedException(BAD_CODE);
    }
    return this.complete(userId, ip, true, async (db) => {
      const used = await db.query('UPDATE mfa_factor SET last_used_step = $2 WHERE user_id = $1 AND (last_used_step IS NULL OR last_used_step < $2)', [userId, step]);
      return (used.rowCount ?? 0) === 1;
    }, device);
  }

  /** A recovery code, used once in place of an authenticator code. */
  async verifyRecoveryCode(challengeToken: string, recoveryCode: string, ip: string | null, device: string | null = null): Promise<Issued<SignedIn>> {
    this.configured();
    await this.limit(ip);
    const userId = await this.challengeSubject(challengeToken);
    const state = await this.pool.query<{ status: string; locked_until: Date | null }>('SELECT status, locked_until FROM app_user WHERE id = $1', [userId]);
    if (!state.rows[0] || state.rows[0].status !== 'active') throw new UnauthorizedException(SIGN_IN_AGAIN);
    if (isLocked(state.rows[0].locked_until)) {
      await this.audit.record({ actorType: 'system', action: 'auth.sign_in_failed', objectType: 'account', objectId: userId, metadata: { reason: 'locked' } });
      throw new UnauthorizedException(BAD_CODE);
    }
    const codes = await this.pool.query<{ id: string; code_hash: string }>(
      'SELECT id, code_hash FROM mfa_recovery_code WHERE user_id = $1 AND used_at IS NULL', [userId]);
    let matched: string | null = null;
    for (const code of codes.rows) {
      if (await verifyPassword(recoveryCode, code.code_hash)) {
        matched = code.id;
        break;
      }
    }
    if (!matched) {
      await this.failed(userId, 'recovery_code');
      throw new UnauthorizedException(BAD_CODE);
    }
    return this.complete(userId, ip, true, async (db) => {
      const used = await db.query('UPDATE mfa_recovery_code SET used_at = now() WHERE id = $1 AND used_at IS NULL', [matched]);
      return (used.rowCount ?? 0) === 1;
    }, device);
  }

  /**
   * Turns a refresh token into a new access token and a new refresh token. A token that was already used means it was
   * copied: the whole sign-in is revoked and the attempt is audited.
   */
  async refresh(token: string | null, ip: string | null): Promise<Issued<SignedIn>> {
    const opts = this.configured();
    if (!token) throw new UnauthorizedException(SIGN_IN_AGAIN);
    const outcome = await withTransaction(this.pool, async (db) => {
      const { rows } = await db.query<{
        session_id: string; user_id: string; used_at: Date | null; expires_at: Date; revoked_at: Date | null; status: string; second_factor: boolean;
      }>(
        `SELECT s.id AS session_id, s.user_id, r.used_at, s.expires_at, s.revoked_at, u.status, s.second_factor
           FROM auth_refresh_token r JOIN auth_session s ON s.id = r.session_id JOIN app_user u ON u.id = s.user_id
          WHERE r.token_hash = $1 FOR UPDATE OF s`, [hashRefreshToken(token)]);
      const row = rows[0];
      if (!row) return { refused: true as const };
      if (row.used_at) {
        await db.query('UPDATE auth_session SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL', [row.session_id]);
        await this.audit.record({
          actorType: 'system', action: 'auth.refresh_reuse', objectType: 'account', objectId: row.user_id,
          requestId: null, metadata: { sessionId: row.session_id, ip: this.addressHash(ip) },
        }, db);
        return { reused: true as const };
      }
      if (row.revoked_at || row.expires_at.getTime() <= Date.now() || row.status !== 'active') return { refused: true as const };
      await db.query('UPDATE auth_refresh_token SET used_at = now() WHERE token_hash = $1', [hashRefreshToken(token)]);
      const next = newRefreshToken();
      await db.query('INSERT INTO auth_refresh_token (token_hash, session_id) VALUES ($1, $2)', [next.hash, row.session_id]);
      await db.query('UPDATE auth_session SET last_used_at = now() WHERE id = $1', [row.session_id]);
      // The session remembers whether it checked a second factor, so a refresh never upgrades a password-only sign-in.
      const issued = await this.access(db, row.user_id, row.session_id, row.expires_at.getTime(), opts, row.second_factor);
      return { issued, refreshToken: next.token, sessionEndsAt: row.expires_at.getTime() };
    });
    if ('reused' in outcome || 'refused' in outcome) throw new UnauthorizedException(SIGN_IN_AGAIN);
    return { body: outcome.issued, refreshToken: outcome.refreshToken, sessionEndsAt: outcome.sessionEndsAt };
  }

  /** Ends the sign-in that the refresh token belongs to. Safe to repeat. */
  async signOut(token: string | null): Promise<void> {
    if (!token) return;
    await withTransaction(this.pool, async (db) => {
      const { rows } = await db.query<{ session_id: string; user_id: string }>(
        `UPDATE auth_session s SET revoked_at = now() FROM auth_refresh_token r
          WHERE r.token_hash = $1 AND s.id = r.session_id AND s.revoked_at IS NULL RETURNING s.id AS session_id, s.user_id`,
        [hashRefreshToken(token)]);
      if (rows[0]) {
        await this.audit.record({ actorType: 'human', actorId: rows[0].user_id, action: 'auth.sign_out', objectType: 'account', objectId: rows[0].user_id, metadata: { sessionId: rows[0].session_id } }, db);
      }
    });
  }

  // ---------------------------------------------------------------- internals

  private configured(): SignInOptions {
    if (!this.options) throw new ServiceUnavailableException('Sign-in is not configured on this server.');
    return this.options;
  }

  /** Starts a sign-in for an account that has passed both steps: a session, a refresh token and an access token. */
  private async complete(
    userId: string, ip: string | null, secondFactor: boolean, recordSecondFactor: (db: PoolClient | Pool) => Promise<boolean>, device: string | null = null,
  ): Promise<Issued<SignedIn>> {
    const opts = this.configured();
    const outcome = await withTransaction(this.pool, async (db) => {
      if (!(await recordSecondFactor(db))) return null;
      await db.query('UPDATE app_user SET failed_sign_ins = 0, last_sign_in_at = now() WHERE id = $1', [userId]);
      const session = await db.query<{ id: string; expires_at: Date }>(
        `INSERT INTO auth_session (user_id, expires_at, second_factor, device) VALUES ($1, now() + make_interval(secs => $2), $3, $4) RETURNING id, expires_at`,
        [userId, sessionSecondsOf(opts), secondFactor, cleanDevice(device)]);
      const refresh = newRefreshToken();
      await db.query('INSERT INTO auth_refresh_token (token_hash, session_id) VALUES ($1, $2)', [refresh.hash, session.rows[0]!.id]);
      const issued = await this.access(db, userId, session.rows[0]!.id, session.rows[0]!.expires_at.getTime(), opts, secondFactor);
      await this.audit.record({
        actorType: 'human', actorId: userId, action: 'auth.sign_in', objectType: 'account', objectId: userId,
        metadata: { sessionId: session.rows[0]!.id, ip: this.addressHash(ip), secondFactor },
      }, db);
      return { issued, refreshToken: refresh.token, sessionEndsAt: session.rows[0]!.expires_at.getTime() };
    });
    if (!outcome) throw new UnauthorizedException(BAD_CODE);
    return { body: outcome.issued, refreshToken: outcome.refreshToken, sessionEndsAt: outcome.sessionEndsAt };
  }

  /** An access token for a sign-in. `secondFactor` says whether this sign-in checked a code; it decides the token's `mfa` claim. */
  private async access(db: PoolClient | Pool, userId: string, sessionId: string, sessionEndsAt: number, opts: SignInOptions, secondFactor: boolean): Promise<SignedIn> {
    const roles = await db.query<{ role_key: string }>('SELECT role_key FROM user_role WHERE user_id = $1 ORDER BY role_key', [userId]);
    const { token, expiresAt } = await issueAccessToken({
      key: opts.privateKey, issuer: opts.issuer, audience: opts.audience, subject: userId,
      roles: roles.rows.map((r) => r.role_key), mfa: secondFactor, sessionId, sessionEndsAt,
    });
    return {
      status: 'signed_in', accessToken: token, accessExpiresAt: new Date(expiresAt).toISOString(), sessionExpiresAt: new Date(sessionEndsAt).toISOString(),
    };
  }

  private async challengeSubject(token: string): Promise<string> {
    const opts = this.configured();
    try {
      const { payload } = await jwtVerify(token, opts.publicKey, { issuer: opts.issuer, audience: `${opts.audience}:mfa`, algorithms: ['ES256'] });
      if (payload.purpose !== 'mfa' || typeof payload.sub !== 'string') throw new Error('not a code challenge');
      return payload.sub;
    } catch {
      throw new UnauthorizedException(SIGN_IN_AGAIN);
    }
  }

  /**
   * Development only (ADR-064): the dev accounts, for the newsroom's sign-in page. Answers 404 unless DEV_QUICK_LOGIN is on.
   * Only accounts on the reserved dev address are listed.
   */
  async devAccounts(): Promise<DevAccount[]> {
    this.requireDevQuickLogin();
    const { rows } = await this.pool.query<{ email: string; display_name: string; roles: string[] }>(
      `SELECT u.email, u.display_name,
              COALESCE(array_agg(ur.role_key ORDER BY ur.role_key) FILTER (WHERE ur.role_key IS NOT NULL), '{}') AS roles
         FROM app_user u
         LEFT JOIN user_role ur ON ur.user_id = u.id
        WHERE u.status = 'active' AND lower(u.email) LIKE '%@' || $1
        GROUP BY u.id, u.email, u.display_name
        ORDER BY u.email`,
      [DEV_ACCOUNT_DOMAIN],
    );
    return rows.map((r) => ({ email: r.email, displayName: r.display_name, roles: r.roles }));
  }

  /**
   * Development only (ADR-064): signs in as a dev account with no password and no code, and issues the same session as a
   * full sign-in. Three gates: the setting is on (the environment check refuses it in production), the account is on the
   * reserved dev address, and it is active. Anything else answers 404, so the endpoint does not confirm which accounts exist.
   * Every use is written to the audit log.
   */
  async devSignIn(email: string, ip: string | null, device: string | null = null): Promise<Issued<SignedIn>> {
    this.requireDevQuickLogin();
    const address = email.trim().toLowerCase();
    if (!address.endsWith(`@${DEV_ACCOUNT_DOMAIN}`)) throw new NotFoundException();
    const { rows } = await this.pool.query<{ id: string; status: string }>('SELECT id, status FROM app_user WHERE lower(email) = $1', [address]);
    const account = rows[0];
    if (!account || account.status !== 'active') throw new NotFoundException();
    await this.audit.record({
      actorType: 'human', actorId: account.id, action: 'auth.dev_sign_in', objectType: 'account', objectId: account.id,
      metadata: { ip: this.addressHash(ip) },
    }, this.pool);
    // The dev sign-in counts as a second-factor sign-in, so privileged actions work in development (ADR-064).
    return this.complete(account.id, ip, true, async () => true, device);
  }

  private requireDevQuickLogin(): void {
    if (!this.options?.devQuickLogin) throw new NotFoundException();
  }

  /** Counts one attempt from an address; throws 429 past the limit. Also used by the enrolment step. */
  async throttle(ip: string | null): Promise<void> {
    await this.limit(ip);
  }

  /** One failed step counts towards the lockout. Five in a row lock the account for 15 minutes. */
  private async failed(userId: string, reason: 'password' | 'code' | 'recovery_code'): Promise<void> {
    await withTransaction(this.pool, async (db) => {
      const { locked: locking } = await registerFailure(db, userId);
      await this.audit.record({
        actorType: 'system', action: locking ? 'auth.locked' : 'auth.sign_in_failed', objectType: 'account', objectId: userId,
        metadata: { reason },
      }, db);
    });
  }

  private async auditAnonymous(action: string, metadata: Record<string, unknown>, ip: string | null): Promise<void> {
    await this.audit.record({ actorType: 'system', action, objectType: 'account', objectId: 'anonymous', metadata: { ...metadata, ip: this.addressHash(ip) } });
  }

  /** The address as a hash, so a log or audit row never holds an address (docs/12). */
  private addressHash(ip: string | null): string | null {
    return ip ? createHash('sha256').update(`${this.views.hashSecret ?? ''}|${ip}`).digest('hex').slice(0, 32) : null;
  }

  /**
   * The attempts from one address across the sign-in endpoints, in windows set by `rate_limit.login`. Without Redis
   * nothing is limited. A test may pin the count with `attemptsPerMinute` in the options.
   */
  private async limit(ip: string | null): Promise<void> {
    if (!this.redis || !ip) return;
    const set = await this.loginLimit();
    const slot = Math.floor(Date.now() / 1000 / set.windowSeconds);
    const key = `${this.views.prefix}:rl:signin:${slot}:${this.addressHash(ip)}`;
    let count: number;
    try {
      count = await countInWindow(this.redis, key, set.windowSeconds);
    } catch (err) {
      if (!(err instanceof RateLimitUnavailableError)) throw err;
      // Refused, not let through: this limit is what stops guessing (ADR-058).
      throw new ServiceUnavailableException('Sign-in is temporarily unavailable. Try again shortly.');
    }
    if (count > set.limit) throw new HttpException('Too many attempts. Try again shortly.', 429);
  }

  /**
   * The sign-in limit from its configuration row. A row that is missing or breaks the floor (contracts) falls back to
   * the floor's own default, so a bad edit cannot loosen sign-in.
   */
  private async loginLimit(): Promise<{ limit: number; windowSeconds: number }> {
    if (this.options?.attemptsPerMinute !== undefined) return { limit: this.options.attemptsPerMinute, windowSeconds: 60 };
    const { rows } = await this.pool.query<{ value: unknown }>(
      `SELECT value FROM configuration WHERE key = 'rate_limit.login' AND scope = 'global'`);
    const parsed = loginRateLimitSchema.safeParse(rows[0]?.value);
    return parsed.success ? parsed.data : { limit: ATTEMPTS_PER_MINUTE, windowSeconds: 60 };
  }
}
