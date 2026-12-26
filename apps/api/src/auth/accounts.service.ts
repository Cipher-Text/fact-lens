import { randomBytes, randomInt } from 'node:crypto';
import {
  BadRequestException, ConflictException, HttpException, Inject, Injectable, Logger, NotFoundException, ServiceUnavailableException, UnauthorizedException,
} from '@nestjs/common';
import type {
  Account, AccountRoles, AccountStatusChange, AdminPasswordSet, Invitation, InvitationAccepted, InvitationCreate, MfaDisable, MfaEnrolment, MfaPolicy, MfaStatus,
  PasswordChange, RecoveryCodes, RoleOption,
} from '@fact-lens/contracts';
import { jwtVerify, SignJWT } from 'jose';
import type { Pool, PoolClient } from 'pg';
import { AuditService } from '../audit/audit.service';
import type { Actor } from '../common/http';
import { PG_POOL } from '../db/pool';
import { MAILER, type Mailer } from '../mail/mailer';
import { withTransaction } from '../db/transaction';
import { hashPassword, isCommonPassword, verifyPassword } from './credentials';
import { isLocked, registerFailure } from './lockout';
import { MfaPolicyService } from './mfa-policy.service';
import { DEV_ACCOUNT_DOMAIN, SIGNIN_OPTIONS, type SignInOptions } from './sign-in.options';
import { decryptSecret, encryptSecret, hashRefreshToken } from './tokens';
import { newSecret, otpauthUrl, verifyCode } from './totp';

/** An invitation is good for three days; a setup for the authenticator app, fifteen minutes. */
const INVITATION_HOURS = 72;
const ENROLMENT_SECONDS = 15 * 60;
const RECOVERY_CODES = 10;
/** No look-alike characters: no 0, o, 1, l, i. */
const RECOVERY_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const ISSUER_NAME = 'Fact Lens';

type Db = Pool | PoolClient;

/**
 * Account administration (ADR-046, docs/plans/auth-in-app.md, step A5). An administrator invites people, resets an
 * account's sign-in, sets roles, and turns accounts on or off. A new person accepts the invitation, sets a password,
 * confirms an authenticator app, and only then can sign in. Every change is audited in the same transaction.
 */
@Injectable()
export class AccountsService {
  private readonly logger = new Logger('Accounts');

  constructor(
    @Inject(PG_POOL) private readonly pool: Pool,
    @Inject(AuditService) private readonly audit: AuditService,
    @Inject(SIGNIN_OPTIONS) private readonly options: SignInOptions | null,
    @Inject(MfaPolicyService) private readonly policy: MfaPolicyService,
    @Inject(MAILER) private readonly mailer: Mailer | null,
  ) {}

  /** The roles that exist, by name, for choosing roles when inviting or changing an account. */
  async roleOptions(): Promise<RoleOption[]> {
    const { rows } = await this.pool.query<{ key: string; name: string; description: string | null }>(
      'SELECT key, name, description FROM app_role ORDER BY lower(name), key');
    return rows;
  }

  async list(): Promise<Account[]> {
    const { rows } = await this.pool.query<{
      id: string; email: string; display_name: string; status: Account['status']; role_keys: string[];
      mfa_confirmed: boolean; locked_until: Date | null; last_sign_in_at: Date | null;
    }>(
      `SELECT u.id, u.email, u.display_name, u.status,
              COALESCE(array_agg(ur.role_key ORDER BY ur.role_key) FILTER (WHERE ur.role_key IS NOT NULL), '{}') AS role_keys,
              COALESCE(f.confirmed_at IS NOT NULL, false) AS mfa_confirmed, u.locked_until, u.last_sign_in_at
         FROM app_user u
         LEFT JOIN user_role ur ON ur.user_id = u.id
         LEFT JOIN mfa_factor f ON f.user_id = u.id
        GROUP BY u.id, f.confirmed_at
        ORDER BY lower(u.email)`);
    return rows.map((r) => ({
      id: r.id, email: r.email, displayName: r.display_name, status: r.status, roleKeys: r.role_keys, mfaConfirmed: r.mfa_confirmed,
      lockedUntil: r.locked_until?.toISOString() ?? null, lastSignInAt: r.last_sign_in_at?.toISOString() ?? null,
    }));
  }

  /** Creates an account in the invited state with its roles, and returns the one-time link to pass on. */
  async invite(input: InvitationCreate, actor: Actor): Promise<Invitation> {
    const opts = this.configured();
    const token = randomBytes(32).toString('base64url');
    const result = await withTransaction(this.pool, async (db) => {
      const taken = await db.query('SELECT 1 FROM app_user WHERE lower(email) = lower($1)', [input.email]);
      if (taken.rows[0]) throw new ConflictException({ message: 'That email address already has an account.', reason: 'email_taken' });
      const user = await db.query<{ id: string }>(
        `INSERT INTO app_user (email, display_name) VALUES ($1, $2) RETURNING id`, [input.email, input.displayName]);
      const userId = user.rows[0]!.id;
      await this.setRoleRows(db, userId, input.roleKeys);
      const expiry = await this.insertInvitation(db, userId, token, actor);
      await this.audit.record({
        actorType: 'human', actorId: actor.principal.subject, action: 'account.invite', objectType: 'account', objectId: userId,
        requestId: actor.requestId, metadata: { roles: input.roleKeys },
      }, db);
      return { userId, expiresAt: expiry };
    });
    return this.handOver(opts, result.userId, result.expiresAt, token);
  }

  /** A new link for an account, for someone who forgot a password or lost the authenticator app. Earlier links stop working. */
  async reissue(userId: string, actor: Actor): Promise<Invitation> {
    const opts = this.configured();
    const token = await withTransaction(this.pool, async (db) => {
      const user = await db.query<{ id: string }>('SELECT id FROM app_user WHERE id = $1 AND status <> \'disabled\' FOR UPDATE', [userId]);
      if (!user.rows[0]) throw new NotFoundException('Not found');
      await db.query('UPDATE auth_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
      return this.replaceInvitation(db, userId, actor);
    });
    return this.handOver(opts, userId, token.expiresAt, token.token);
  }

  /** Emails the link where email is set up. It is returned either way, so it can still be passed on by hand. */
  private async handOver(opts: SignInOptions, userId: string, expiresAt: Date, token: string): Promise<Invitation> {
    const link = this.linkFor(opts, token);
    let emailed = false;
    if (this.mailer) {
      try {
        await this.mailer.send({
          to: await this.emailOf(userId),
          subject: 'Set up your Fact Lens newsroom account',
          text: `An administrator made a setup link for your Fact Lens newsroom account.\n\nOpen it to choose a password:\n${link}\n\nThe link works once, for ${INVITATION_HOURS / 24} days. If you did not expect this, ignore this message.\n`,
        });
        emailed = true;
      } catch (err) {
        this.logger.warn(`A setup email was not sent: ${err instanceof Error ? err.message : 'unknown error'}`);
      }
    }
    return { userId, expiresAt: expiresAt.toISOString(), link, emailed };
  }

  /**
   * Accepts an invitation: sets the password and starts the authenticator setup. The account cannot sign in until the
   * setup is confirmed. Existing sessions of the account end.
   */
  async accept(token: string, password: string): Promise<InvitationAccepted> {
    const opts = this.configured();
    if (isCommonPassword(password)) throw new BadRequestException({ message: 'Choose a less common password.', reason: 'common_password' });
    const hash = await hashPassword(password);
    const secret = newSecret();
    const optional = (await this.policy.get()) === 'optional';
    const enrolment = await withTransaction(this.pool, async (db) => {
      const { rows } = await db.query<{ id: string; user_id: string; expires_at: Date; used_at: Date | null }>(
        'SELECT id, user_id, expires_at, used_at FROM auth_invitation WHERE token_hash = $1 FOR UPDATE', [hashRefreshToken(token)]);
      const inv = rows[0];
      if (!inv || inv.used_at || inv.expires_at.getTime() <= Date.now()) {
        throw new BadRequestException({ message: 'This invitation is no longer valid. Ask for a new one.', reason: 'invalid_invitation' });
      }
      // A disabled account must not turn itself back on through a link issued before it was disabled.
      const state = await db.query<{ status: string }>('SELECT status FROM app_user WHERE id = $1 FOR UPDATE', [inv.user_id]);
      if (state.rows[0]?.status === 'disabled') {
        throw new BadRequestException({ message: 'This invitation is no longer valid. Ask for a new one.', reason: 'invalid_invitation' });
      }
      await db.query('UPDATE auth_invitation SET used_at = now() WHERE id = $1', [inv.id]);
      // Where people may choose, the account is active at once and the authenticator setup can be skipped; otherwise it
      // stays invited until the setup is confirmed.
      await db.query(`UPDATE app_user SET password_hash = $2, status = $3, failed_sign_ins = 0, locked_until = NULL WHERE id = $1`, [inv.user_id, hash, optional ? 'active' : 'invited']);
      await db.query('UPDATE auth_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [inv.user_id]);
      await db.query(
        `INSERT INTO mfa_factor (user_id, secret_encrypted, confirmed_at) VALUES ($1, $2, NULL)
         ON CONFLICT (user_id) DO UPDATE SET secret_encrypted = EXCLUDED.secret_encrypted, last_used_step = NULL, confirmed_at = NULL`,
        [inv.user_id, encryptSecret(Buffer.from(secret, 'utf8'), opts.encryptionKey)]);
      await this.audit.record({ actorType: 'human', actorId: inv.user_id, action: 'account.invitation_accepted', objectType: 'account', objectId: inv.user_id }, db);
      return inv.user_id;
    });
    const enrolmentToken = await new SignJWT({ purpose: 'enrol' })
      .setProtectedHeader({ alg: 'ES256' })
      .setIssuer(opts.issuer)
      .setAudience(`${opts.audience}:enrol`)
      .setSubject(enrolment)
      .setIssuedAt()
      .setExpirationTime(`${ENROLMENT_SECONDS}s`)
      .sign(opts.privateKey);
    return {
      secret,
      otpauthUrl: otpauthUrl(secret, await this.emailOf(enrolment), ISSUER_NAME),
      enrolmentToken,
      mfaOptional: optional,
    };
  }

  /**
   * Confirms the authenticator app with its first code. The account becomes active and gets ten recovery codes, shown
   * once. Confirming twice is refused.
   */
  async confirmEnrolment(enrolmentToken: string, code: string): Promise<RecoveryCodes> {
    const opts = this.configured();
    let userId: string;
    try {
      const { payload } = await jwtVerify(enrolmentToken, opts.publicKey, { issuer: opts.issuer, audience: `${opts.audience}:enrol`, algorithms: ['ES256'] });
      if (payload.purpose !== 'enrol' || typeof payload.sub !== 'string') throw new Error('not an enrolment');
      userId = payload.sub;
    } catch {
      throw new UnauthorizedException('The setup has expired. Ask for a new invitation.');
    }
    const { rows } = await this.pool.query<{ secret_encrypted: Buffer; confirmed_at: Date | null; last_used_step: string | null; status: string }>(
      `SELECT f.secret_encrypted, f.confirmed_at, f.last_used_step, u.status
         FROM mfa_factor f JOIN app_user u ON u.id = f.user_id WHERE f.user_id = $1`, [userId]);
    const row = rows[0];
    if (!row) throw new UnauthorizedException('The setup has expired. Ask for a new invitation.');
    if (row.confirmed_at) throw new ConflictException({ message: 'The authenticator app is already set up.', reason: 'already_confirmed' });
    const secret = decryptSecret(row.secret_encrypted, opts.encryptionKey).toString('utf8');
    const step = verifyCode(secret, code, Math.floor(Date.now() / 1000), row.last_used_step === null ? null : Number(row.last_used_step));
    if (step === null) throw new UnauthorizedException('The code is not correct.');
    const codes = Array.from({ length: RECOVERY_CODES }, () => newRecoveryCode());
    const hashes = await Promise.all(codes.map((c) => hashPassword(c)));
    await withTransaction(this.pool, async (db) => {
      await db.query('UPDATE mfa_factor SET confirmed_at = now(), last_used_step = $2 WHERE user_id = $1', [userId, step]);
      await db.query(`UPDATE app_user SET status = 'active' WHERE id = $1 AND status = 'invited'`, [userId]);
      await db.query('DELETE FROM mfa_recovery_code WHERE user_id = $1', [userId]);
      for (const hash of hashes) await db.query('INSERT INTO mfa_recovery_code (user_id, code_hash) VALUES ($1, $2)', [userId, hash]);
      await this.audit.record({ actorType: 'human', actorId: userId, action: 'account.mfa_confirmed', objectType: 'account', objectId: userId }, db);
    });
    return { recoveryCodes: codes };
  }

  /** Replaces the roles of an account. The account keeps its sign-in; the next refresh carries the new roles. */
  async setRoles(userId: string, input: AccountRoles, actor: Actor): Promise<Account> {
    await withTransaction(this.pool, async (db) => {
      await this.requireUser(db, userId);
      if (!input.roleKeys.includes('admin')) {
        if (userId === actor.principal.subject) {
          throw new BadRequestException({ message: 'You cannot remove your own administrator role.', reason: 'own_account' });
        }
        await this.requireAnotherAdmin(db, userId);
      }
      await this.setRoleRows(db, userId, input.roleKeys);
      await this.audit.record({
        actorType: 'human', actorId: actor.principal.subject, action: 'account.roles', objectType: 'account', objectId: userId,
        requestId: actor.requestId, metadata: { roles: input.roleKeys },
      }, db);
    });
    return this.one(userId);
  }

  /**
   * A person changes their own password. The current one must be right. Every sign-in of the account ends, this one
   * included, so the person signs in again with the new password. A wrong current password is audited.
   */
  async changeOwnPassword(userId: string, input: PasswordChange, actor: Actor): Promise<void> {
    if (isCommonPassword(input.newPassword)) throw new BadRequestException({ message: 'Choose a less common password.', reason: 'common_password' });
    const { rows } = await this.pool.query<{ id: string; password_hash: string | null; status: string; locked_until: Date | null }>(
      'SELECT id, password_hash, status, locked_until FROM app_user WHERE id::text = $1', [userId]);
    const user = rows[0];
    if (!user || !user.password_hash || user.status !== 'active') throw new NotFoundException('Not found');
    // A locked account takes no more guesses here either, so this form is not a way round the lockout.
    if (isLocked(user.locked_until)) throw new HttpException('Too many wrong attempts. Try again later.', 429);
    if (!(await verifyPassword(input.currentPassword, user.password_hash))) {
      const { locked } = await withTransaction(this.pool, async (db) => {
        const outcome = await registerFailure(db, user.id);
        await this.audit.record({
          actorType: 'human', actorId: userId, action: outcome.locked ? 'auth.locked' : 'account.password_change_failed', objectType: 'account',
          objectId: user.id, requestId: actor.requestId, metadata: { reason: 'current_password' },
        }, db);
        return outcome;
      });
      if (locked) throw new HttpException('Too many wrong attempts. Try again later.', 429);
      throw new BadRequestException({ message: 'The current password is not correct.', reason: 'wrong_password' });
    }
    const hash = await hashPassword(input.newPassword);
    await withTransaction(this.pool, async (db) => {
      await db.query('UPDATE app_user SET password_hash = $2, failed_sign_ins = 0, locked_until = NULL WHERE id = $1 AND status = \'active\'', [user.id, hash]);
      await db.query('UPDATE auth_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [user.id]);
      await this.audit.record({
        actorType: 'human', actorId: userId, action: 'account.password_changed', objectType: 'account', objectId: user.id, requestId: actor.requestId,
      }, db);
    });
  }

  /**
   * An administrator sets a new password for another account. Its sign-ins end and a lock is lifted; the authenticator
   * app stays, so the account still needs a code. An administrator changes their own password another way.
   */
  async setPassword(userId: string, input: AdminPasswordSet, actor: Actor): Promise<Account> {
    if (userId === actor.principal.subject) {
      throw new BadRequestException({ message: 'Change your own password from your account, not here.', reason: 'own_account' });
    }
    if (isCommonPassword(input.newPassword)) throw new BadRequestException({ message: 'Choose a less common password.', reason: 'common_password' });
    const hash = await hashPassword(input.newPassword);
    await withTransaction(this.pool, async (db) => {
      await this.requireUser(db, userId);
      await db.query('UPDATE app_user SET password_hash = $2, failed_sign_ins = 0, locked_until = NULL WHERE id = $1', [userId, hash]);
      await db.query('UPDATE auth_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
      await this.audit.record({
        actorType: 'human', actorId: actor.principal.subject, action: 'account.password_set', objectType: 'account', objectId: userId,
        requestId: actor.requestId,
      }, db);
    });
    return this.one(userId);
  }

  /**
   * Turns an account off (ending its sign-ins) or on. A disabled account that never finished its setup goes back to
   * `invited` instead of `active`: it still cannot sign in, and an administrator can now make it a new setup link.
   */
  async setStatus(userId: string, input: AccountStatusChange, actor: Actor): Promise<Account> {
    await withTransaction(this.pool, async (db) => {
      const user = await this.requireUser(db, userId);
      if (input.status === 'disabled') {
        if (userId === actor.principal.subject) {
          throw new BadRequestException({ message: 'You cannot turn off your own account.', reason: 'own_account' });
        }
        await this.requireAnotherAdmin(db, userId);
        await db.query(`UPDATE app_user SET status = 'disabled' WHERE id = $1`, [userId]);
        await db.query('UPDATE auth_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
        await db.query('UPDATE auth_invitation SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [userId]);
        await db.query('UPDATE auth_password_reset SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [userId]);
      } else {
        const factor = await db.query('SELECT 1 FROM mfa_factor WHERE user_id = $1 AND confirmed_at IS NOT NULL', [userId]);
        const needsFactor = (await this.policy.get(db)) === 'required';
        const ready = Boolean(user.password_hash) && !(needsFactor && !factor.rows[0]);
        if (!ready && user.status !== 'disabled') {
          throw new ConflictException({ message: 'This account has not finished setting up.', reason: 'not_ready' });
        }
        await db.query('UPDATE app_user SET status = $2, failed_sign_ins = 0, locked_until = NULL WHERE id = $1', [userId, ready ? 'active' : 'invited']);
      }
      await this.audit.record({
        actorType: 'human', actorId: actor.principal.subject, action: input.status === 'disabled' ? 'account.disabled' : 'account.enabled',
        objectType: 'account', objectId: userId, requestId: actor.requestId,
      }, db);
    });
    return this.one(userId);
  }

  // ---------------------------------------------------------------- the authenticator policy and each person's choice

  /** The policy in force, for the administrator's panel. */
  currentPolicy(): Promise<MfaPolicy> {
    return this.policy.get();
  }

  /**
   * Changes the policy. Moving to `required` is refused while an active account has no confirmed authenticator,
   * because that account could not sign in afterwards (the dev sign-in accounts do not count: they never use the
   * password step). They set theirs up first, from Your account.
   */
  async changePolicy(next: MfaPolicy, actor: Actor): Promise<MfaPolicy> {
    if (next === 'required') {
      const { rows } = await this.pool.query<{ n: number }>(
        `SELECT count(*)::int AS n FROM app_user u
          WHERE u.status = 'active' AND lower(u.email) NOT LIKE '%@' || $1
            AND NOT EXISTS (SELECT 1 FROM mfa_factor f WHERE f.user_id = u.id AND f.confirmed_at IS NOT NULL)`, [DEV_ACCOUNT_DOMAIN]);
      const without = rows[0]?.n ?? 0;
      if (without > 0) {
        throw new ConflictException({
          message: `${without} active ${without === 1 ? 'account has' : 'accounts have'} no authenticator app yet. They need to turn it on first, or they could not sign in.`,
          reason: 'accounts_without_mfa',
        });
      }
    }
    return this.policy.set(next, actor);
  }

  /** The signed-in person's own authenticator status. */
  async mfaStatus(userId: string): Promise<MfaStatus> {
    const { rows } = await this.pool.query<{ enabled: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM mfa_factor f WHERE f.user_id = u.id AND f.confirmed_at IS NOT NULL) AS enabled FROM app_user u WHERE u.id::text = $1`, [userId]);
    if (!rows[0]) throw new NotFoundException('Not found');
    const policy = await this.policy.get();
    return { enabled: rows[0].enabled, policy, canTurnOff: rows[0].enabled && policy === 'optional' };
  }

  /** Starts turning on the authenticator for the signed-in person: a new secret, not active until a code confirms it. */
  async startOwnEnrolment(userId: string): Promise<MfaEnrolment> {
    const opts = this.configured();
    const secret = newSecret();
    const email = await this.pool.query<{ id: string; email: string }>(`SELECT id, email FROM app_user WHERE id::text = $1 AND status = 'active'`, [userId]);
    const user = email.rows[0];
    if (!user) throw new NotFoundException('Not found');
    const saved = await this.pool.query(
      `INSERT INTO mfa_factor (user_id, secret_encrypted, confirmed_at) VALUES ($1, $2, NULL)
       ON CONFLICT (user_id) DO UPDATE SET secret_encrypted = EXCLUDED.secret_encrypted, last_used_step = NULL
        WHERE mfa_factor.confirmed_at IS NULL`,
      [user.id, encryptSecret(Buffer.from(secret, 'utf8'), opts.encryptionKey)]);
    if ((saved.rowCount ?? 0) === 0) throw new ConflictException({ message: 'The authenticator app is already on.', reason: 'already_confirmed' });
    return { secret, otpauthUrl: otpauthUrl(secret, user.email, ISSUER_NAME) };
  }

  /**
   * Confirms the authenticator the signed-in person started. They get ten recovery codes, shown once, and every sign-in
   * of the account ends (this one included), so the next one asks for a code. A wrong code counts towards the lockout.
   */
  async confirmOwnEnrolment(userId: string, code: string, actor: Actor): Promise<RecoveryCodes> {
    const opts = this.configured();
    const { rows } = await this.pool.query<{ id: string; secret_encrypted: Buffer; confirmed_at: Date | null; last_used_step: string | null; locked_until: Date | null }>(
      `SELECT u.id, f.secret_encrypted, f.confirmed_at, f.last_used_step, u.locked_until
         FROM mfa_factor f JOIN app_user u ON u.id = f.user_id WHERE u.id::text = $1 AND u.status = 'active'`, [userId]);
    const row = rows[0];
    if (!row) throw new NotFoundException('Not found');
    if (row.confirmed_at) throw new ConflictException({ message: 'The authenticator app is already on.', reason: 'already_confirmed' });
    if (isLocked(row.locked_until)) throw new HttpException('Too many wrong attempts. Try again later.', 429);
    const secret = decryptSecret(row.secret_encrypted, opts.encryptionKey).toString('utf8');
    const step = verifyCode(secret, code, Math.floor(Date.now() / 1000), row.last_used_step === null ? null : Number(row.last_used_step));
    if (step === null) {
      const { locked } = await registerFailure(this.pool, row.id);
      if (locked) throw new HttpException('Too many wrong attempts. Try again later.', 429);
      throw new BadRequestException({ message: 'The code is not correct.', reason: 'wrong_code' });
    }
    const codes = Array.from({ length: RECOVERY_CODES }, () => newRecoveryCode());
    const hashes = await Promise.all(codes.map((c) => hashPassword(c)));
    await withTransaction(this.pool, async (db) => {
      await db.query('UPDATE mfa_factor SET confirmed_at = now(), last_used_step = $2 WHERE user_id = $1', [row.id, step]);
      await db.query('DELETE FROM mfa_recovery_code WHERE user_id = $1', [row.id]);
      for (const hash of hashes) await db.query('INSERT INTO mfa_recovery_code (user_id, code_hash) VALUES ($1, $2)', [row.id, hash]);
      await db.query('UPDATE auth_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [row.id]);
      await this.audit.record({
        actorType: 'human', actorId: userId, action: 'account.mfa_confirmed', objectType: 'account', objectId: row.id, requestId: actor.requestId,
        metadata: { self: true },
      }, db);
    });
    return { recoveryCodes: codes };
  }

  /**
   * Turns the signed-in person's own authenticator off. Only where the policy lets people choose, and only with two
   * proofs: the current password and a current code (or a recovery code). Wrong proofs count towards the lockout. The
   * authenticator and the recovery codes are deleted and every sign-in of the account ends.
   */
  async disableOwnMfa(userId: string, input: MfaDisable, actor: Actor): Promise<void> {
    if ((await this.policy.get()) !== 'optional') {
      throw new ConflictException({ message: 'The authenticator app is required here, so it cannot be turned off.', reason: 'mfa_required_by_policy' });
    }
    const proof = await this.proveSecondFactor(userId, input, actor, 'account.mfa_disable_failed');
    await withTransaction(this.pool, async (db) => {
      await db.query('DELETE FROM mfa_recovery_code WHERE user_id = $1', [proof.id]);
      await db.query('DELETE FROM mfa_factor WHERE user_id = $1', [proof.id]);
      await db.query('UPDATE auth_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [proof.id]);
      await this.audit.record({
        actorType: 'human', actorId: userId, action: 'account.mfa_disabled', objectType: 'account', objectId: proof.id, requestId: actor.requestId,
        metadata: { self: true, proof: proof.recoveryId ? 'recovery_code' : 'code' },
      }, db);
    });
  }

  /**
   * Makes ten new recovery codes for the signed-in person, replacing the old ones (a lost list, or most of them used).
   * Needs the current password and a current code from the app (a recovery code also works, and is then spent with the
   * rest). Shown once. The person stays signed in. Wrong proofs count towards the lockout.
   */
  async regenerateRecoveryCodes(userId: string, input: MfaDisable, actor: Actor): Promise<RecoveryCodes> {
    const proof = await this.proveSecondFactor(userId, input, actor, 'account.recovery_codes_failed');
    const codes = Array.from({ length: RECOVERY_CODES }, () => newRecoveryCode());
    const hashes = await Promise.all(codes.map((c) => hashPassword(c)));
    await withTransaction(this.pool, async (db) => {
      // The code used is recorded so it cannot be used again for another step.
      if (proof.step !== null) await db.query('UPDATE mfa_factor SET last_used_step = $2 WHERE user_id = $1', [proof.id, proof.step]);
      await db.query('DELETE FROM mfa_recovery_code WHERE user_id = $1', [proof.id]);
      for (const hash of hashes) await db.query('INSERT INTO mfa_recovery_code (user_id, code_hash) VALUES ($1, $2)', [proof.id, hash]);
      await this.audit.record({
        actorType: 'human', actorId: userId, action: 'account.recovery_codes_regenerated', objectType: 'account', objectId: proof.id,
        requestId: actor.requestId, metadata: { proof: proof.recoveryId ? 'recovery_code' : 'code' },
      }, db);
    });
    return { recoveryCodes: codes };
  }

  /**
   * Two proofs from the signed-in person: the current password and a current authenticator code (or an unused recovery
   * code). A locked account takes no guesses; a wrong proof counts towards the lockout and is audited as `failedAction`.
   * Returns the account id, the time step of the code used (if any) and the recovery code used (if any).
   */
  private async proveSecondFactor(userId: string, input: MfaDisable, actor: Actor, failedAction: string): Promise<{ id: string; step: number | null; recoveryId: string | null }> {
    const opts = this.configured();
    const { rows } = await this.pool.query<{ id: string; password_hash: string | null; locked_until: Date | null; secret_encrypted: Buffer | null; last_used_step: string | null }>(
      `SELECT u.id, u.password_hash, u.locked_until, f.secret_encrypted, f.last_used_step
         FROM app_user u LEFT JOIN mfa_factor f ON f.user_id = u.id AND f.confirmed_at IS NOT NULL
        WHERE u.id::text = $1 AND u.status = 'active'`, [userId]);
    const user = rows[0];
    if (!user || !user.password_hash) throw new NotFoundException('Not found');
    if (!user.secret_encrypted) throw new ConflictException({ message: 'The authenticator app is not on.', reason: 'not_enabled' });
    if (isLocked(user.locked_until)) throw new HttpException('Too many wrong attempts. Try again later.', 429);

    let recoveryId: string | null = null;
    let step: number | null = null;
    let proven = await verifyPassword(input.currentPassword, user.password_hash);
    if (proven) {
      if (/^\d{6}$/.test(input.code)) {
        const secret = decryptSecret(user.secret_encrypted, opts.encryptionKey).toString('utf8');
        step = verifyCode(secret, input.code, Math.floor(Date.now() / 1000), user.last_used_step === null ? null : Number(user.last_used_step));
        proven = step !== null;
      } else {
        const codes = await this.pool.query<{ id: string; code_hash: string }>('SELECT id, code_hash FROM mfa_recovery_code WHERE user_id = $1 AND used_at IS NULL', [user.id]);
        for (const c of codes.rows) {
          if (await verifyPassword(input.code, c.code_hash)) { recoveryId = c.id; break; }
        }
        proven = recoveryId !== null;
      }
    }
    if (!proven) {
      const { locked } = await withTransaction(this.pool, async (db) => {
        const outcome = await registerFailure(db, user.id);
        await this.audit.record({
          actorType: 'human', actorId: userId, action: outcome.locked ? 'auth.locked' : failedAction, objectType: 'account',
          objectId: user.id, requestId: actor.requestId, metadata: { reason: 'proof' },
        }, db);
        return outcome;
      });
      if (locked) throw new HttpException('Too many wrong attempts. Try again later.', 429);
      throw new BadRequestException({ message: 'The password or the code is not correct.', reason: 'wrong_proof' });
    }
    return { id: user.id, step, recoveryId };
  }

  /**
   * An administrator removes another account's authenticator (a lost phone) where people may choose. The account's
   * sign-ins end; it can then sign in with its password and set a new authenticator up. Where the authenticator is
   * required the way back in is a new setup link, so this is refused. An administrator turns their own off themselves.
   */
  async resetMfa(userId: string, actor: Actor): Promise<Account> {
    if ((await this.policy.get()) !== 'optional') {
      throw new ConflictException({ message: 'The authenticator app is required here. Send a new setup link instead.', reason: 'mfa_required_by_policy' });
    }
    if (userId === actor.principal.subject) {
      throw new BadRequestException({ message: 'Turn off your own authenticator from your account page.', reason: 'own_account' });
    }
    await withTransaction(this.pool, async (db) => {
      await this.requireUser(db, userId);
      await db.query('DELETE FROM mfa_recovery_code WHERE user_id = $1', [userId]);
      await db.query('DELETE FROM mfa_factor WHERE user_id = $1', [userId]);
      await db.query('UPDATE auth_session SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL', [userId]);
      await this.audit.record({
        actorType: 'human', actorId: actor.principal.subject, action: 'account.mfa_reset', objectType: 'account', objectId: userId, requestId: actor.requestId,
      }, db);
    });
    return this.one(userId);
  }

  // ---------------------------------------------------------------- internals

  private configured(): SignInOptions {
    if (!this.options) throw new ServiceUnavailableException('Sign-in is not configured on this server.');
    return this.options;
  }

  private linkFor(opts: SignInOptions, token: string): string {
    return `${opts.newsroomUrl.replace(/\/+$/, '')}/sign-in/invitation#token=${token}`;
  }

  private async requireUser(db: Db, userId: string): Promise<{ password_hash: string | null; status: Account['status'] }> {
    const { rows } = await db.query<{ password_hash: string | null; status: Account['status'] }>('SELECT password_hash, status FROM app_user WHERE id = $1 FOR UPDATE', [userId]);
    if (!rows[0]) throw new NotFoundException('Not found');
    return rows[0];
  }

  /**
   * Refuses a change that would leave the newsroom with no active administrator. It matters only when the account is
   * itself an active administrator; the other administrators are locked so two changes cannot each see the other one.
   */
  private async requireAnotherAdmin(db: Db, userId: string): Promise<void> {
    const self = await db.query(
      `SELECT 1 FROM app_user u JOIN user_role ur ON ur.user_id = u.id WHERE u.id = $1 AND u.status = 'active' AND ur.role_key = 'admin'`, [userId]);
    if (!self.rows[0]) return;
    const others = await db.query(
      `SELECT u.id FROM app_user u JOIN user_role ur ON ur.user_id = u.id
        WHERE ur.role_key = 'admin' AND u.status = 'active' AND u.id <> $1 FOR UPDATE OF u`, [userId]);
    if (!others.rows[0]) {
      throw new ConflictException({ message: 'This is the last active administrator. Make another account an administrator first.', reason: 'last_admin' });
    }
  }

  private async setRoleRows(db: Db, userId: string, roleKeys: string[]): Promise<void> {
    await db.query('DELETE FROM user_role WHERE user_id = $1', [userId]);
    for (const role of roleKeys) {
      try {
        await db.query('INSERT INTO user_role (user_id, role_key) VALUES ($1, $2)', [userId, role]);
      } catch (error) {
        if (typeof error === 'object' && error !== null && (error as { code?: string }).code === '23503') {
          throw new BadRequestException({ message: `Unknown role: ${role}`, reason: 'unknown_role' });
        }
        throw error;
      }
    }
  }

  private async replaceInvitation(db: Db, userId: string, actor: Actor): Promise<{ token: string; expiresAt: Date }> {
    await db.query('UPDATE auth_invitation SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [userId]);
    const token = randomBytes(32).toString('base64url');
    const expiresAt = await this.insertInvitation(db, userId, token, actor);
    await this.audit.record({
      actorType: 'human', actorId: actor.principal.subject, action: 'account.invitation_reissued', objectType: 'account', objectId: userId,
      requestId: actor.requestId,
    }, db);
    return { token, expiresAt };
  }

  private async insertInvitation(db: Db, userId: string, token: string, actor: Actor): Promise<Date> {
    const creator = await db.query<{ id: string }>('SELECT id FROM app_user WHERE id::text = $1', [actor.principal.subject]);
    const { rows } = await db.query<{ expires_at: Date }>(
      `INSERT INTO auth_invitation (token_hash, user_id, created_by, expires_at)
       VALUES ($1, $2, $3, now() + make_interval(hours => $4)) RETURNING expires_at`,
      [hashRefreshToken(token), userId, creator.rows[0]?.id ?? null, INVITATION_HOURS]);
    return rows[0]!.expires_at;
  }

  private async one(userId: string): Promise<Account> {
    const found = (await this.list()).find((a) => a.id === userId);
    if (!found) throw new NotFoundException('Not found');
    return found;
  }

  private async emailOf(userId: string): Promise<string> {
    const { rows } = await this.pool.query<{ email: string }>('SELECT email FROM app_user WHERE id = $1', [userId]);
    return rows[0]?.email ?? '';
  }
}

/** One recovery code, in the form xxxx-xxxx, from unambiguous characters. */
export function newRecoveryCode(): string {
  let out = '';
  for (let i = 0; i < 8; i += 1) out += RECOVERY_ALPHABET[randomInt(RECOVERY_ALPHABET.length)];
  return `${out.slice(0, 4)}-${out.slice(4)}`;
}
