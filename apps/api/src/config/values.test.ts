import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT } from 'jose';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { createApp } from '../app';
import { AuditService } from '../audit/audit.service';
import { AuthGuard } from '../auth/auth.guard';
import { AuthorizationService } from '../auth/authorization.service';
import { AUTH_OPTIONS, AuthService, CAPABILITY_STORE } from '../auth/auth.service';
import { PgCapabilityStore } from '../auth/pg-capability-store';
import { createTokenVerifier, TOKEN_VERIFIER } from '../auth/token-verifier';
import { PG_POOL } from '../db/pool';
import { createTestDatabase } from '../db/test-db';
import { seedReferenceData } from '../seed/seed';
import { ConfigValuesController } from './values.controller';

const adminUrl = process.env.TEST_DATABASE_URL;
const ISSUER = 'https://idp.test/';
const AUDIENCE = 'fact-lens-api';

describe.skipIf(!adminUrl)('configuration value endpoint (database)', () => {
  let db: Awaited<ReturnType<typeof createTestDatabase>>;
  let app: NestFastifyApplication;
  let token: (roles: string[], sub?: string) => Promise<string>;

  beforeAll(async () => {
    db = await createTestDatabase(adminUrl!);
    await seedReferenceData(db.pool);

    const { publicKey, privateKey } = await generateKeyPair('ES256');
    const verifier = createTokenVerifier({
      issuer: ISSUER, audience: AUDIENCE, keys: createLocalJWKSet({ keys: [{ ...(await exportJWK(publicKey)), alg: 'ES256' }] }),
    });
    token = (roles, sub = 'admin-1') =>
      new SignJWT({ roles, amr: ['pwd', 'mfa'] }).setProtectedHeader({ alg: 'ES256' }).setSubject(sub)
        .setIssuer(ISSUER).setAudience(AUDIENCE).setExpirationTime('5m').sign(privateKey);

    @Module({
      controllers: [ConfigValuesController],
      providers: [
        { provide: PG_POOL, useValue: db.pool },
        AuditService,
        AuthService,
        AuthorizationService,
        { provide: TOKEN_VERIFIER, useValue: verifier },
        { provide: CAPABILITY_STORE, useValue: new PgCapabilityStore(db.pool) },
        { provide: AUTH_OPTIONS, useValue: { rolesClaim: 'roles', requireMfa: true } },
        { provide: APP_GUARD, useClass: AuthGuard },
      ],
    })
    class M {}
    app = await createApp(M, 'silent');
    await app.init();
    await app.getHttpAdapter().getInstance().ready();
  });

  afterAll(async () => {
    await app?.close();
    await db?.drop();
  });

  const send = async (method: 'GET' | 'PUT', key: string, body?: unknown, roles = ['admin']) =>
    app.inject({
      method, url: key ? `/config/values/${key}` : '/config/values', payload: body as object,
      headers: { authorization: `Bearer ${await token(roles)}` },
    });

  const row = async (key: string) =>
    (await db.pool.query(`SELECT value, version, updated_by FROM configuration WHERE key = $1 AND scope = 'global'`, [key])).rows[0];

  it('lists the rate limits and AI budgets for config.manage only', async () => {
    const ok = await send('GET', '');
    expect(ok.statusCode).toBe(200);
    const keys = (ok.json() as Array<{ key: string }>).map((r) => r.key);
    expect(keys).toHaveLength(15);
    expect(keys).not.toContain('workflow.transition_policy');
    expect(keys).toContain('rate_limit.ai');
    expect((await send('GET', '', undefined, ['managing_editor'])).statusCode).toBe(403);
    expect((await app.inject({ method: 'GET', url: '/config/values' })).statusCode).toBe(401);
  });

  it('changes a rate limit, moves the version on, and audits the old and new value with the reason', async () => {
    const res = await send('PUT', 'rate_limit.ai', { value: { limit: 30, windowSeconds: 60 }, expectedVersion: 1, reason: 'raise for the election desk' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ key: 'rate_limit.ai', version: 2, value: { limit: 30, windowSeconds: 60 } });
    expect(await row('rate_limit.ai')).toMatchObject({ version: 2, updated_by: 'admin-1' });

    const audit = await db.pool.query(`SELECT * FROM audit_event WHERE action = 'configuration.update' AND object_id = 'rate_limit.ai'`);
    expect(audit.rows).toHaveLength(1);
    expect(audit.rows[0]).toMatchObject({
      actor_type: 'human', actor_id: 'admin-1', object_type: 'configuration',
      previous_state: '{"limit":20,"windowSeconds":60}', new_state: '{"limit":30,"windowSeconds":60}',
      reason: 'raise for the election desk',
    });
    expect(audit.rows[0].request_id).toBeTruthy();
  });

  it('changes an AI budget with its model and budget', async () => {
    const res = await send('PUT', 'ai.use_case.translation', {
      value: { provider: 'gemini', model: 'gemini-2.5-flash', monthlyBudgetUsd: 50 }, expectedVersion: 1, reason: 'translation pilot budget',
    });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ version: 2, value: { monthlyBudgetUsd: 50, model: 'gemini-2.5-flash' } });
  });

  it('refuses a value that breaks its floor and leaves the row and the audit alone', async () => {
    const before = await row('rate_limit.ai');
    const auditBefore = (await db.pool.query(`SELECT count(*)::int AS n FROM audit_event WHERE object_id = 'rate_limit.ai'`)).rows[0].n;

    const off = await send('PUT', 'rate_limit.ai', { value: { limit: 0, windowSeconds: 60 }, expectedVersion: 2, reason: 'switch it off' });
    expect(off.statusCode).toBe(400);
    const budget = await send('PUT', 'ai.use_case.summary', {
      value: { provider: 'gemini', model: null, monthlyBudgetUsd: -5 }, expectedVersion: 1, reason: 'negative budget',
    });
    expect(budget.statusCode).toBe(400);

    expect(await row('rate_limit.ai')).toEqual(before);
    const auditAfter = (await db.pool.query(`SELECT count(*)::int AS n FROM audit_event WHERE object_id = 'rate_limit.ai'`)).rows[0].n;
    expect(auditAfter).toBe(auditBefore);
  });

  it('refuses an edit made from an older version', async () => {
    const res = await send('PUT', 'rate_limit.ai', { value: { limit: 40, windowSeconds: 60 }, expectedVersion: 1, reason: 'stale tab' });
    expect(res.statusCode).toBe(409);
    expect(res.json()).toMatchObject({ error: { code: 'conflict', details: { currentVersion: 2 } } });
    expect((await row('rate_limit.ai')).value).toEqual({ limit: 30, windowSeconds: 60 });
  });

  it('does not audit an edit that changes nothing', async () => {
    const res = await send('PUT', 'rate_limit.ai', { value: { limit: 30, windowSeconds: 60 }, expectedVersion: 2, reason: 'same value again' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toMatchObject({ version: 2 });
    const n = await db.pool.query(`SELECT count(*)::int AS n FROM audit_event WHERE object_id = 'rate_limit.ai' AND reason = 'same value again'`);
    expect(n.rows[0].n).toBe(0);
  });

  it('keeps out of reach any key that is not an editable limit or budget', async () => {
    expect((await send('PUT', 'workflow.transition_policy', { value: {}, expectedVersion: 1, reason: 'sneaky change' })).statusCode).toBe(404);
    expect((await send('PUT', 'rate_limit.not_real', { value: { limit: 5, windowSeconds: 60 }, expectedVersion: 1, reason: 'unknown key' })).statusCode).toBe(404);
  });

  it('requires a reason and a version', async () => {
    expect((await send('PUT', 'rate_limit.search', { value: { limit: 60, windowSeconds: 60 }, expectedVersion: 1 })).statusCode).toBe(400);
    expect((await send('PUT', 'rate_limit.search', { value: { limit: 60, windowSeconds: 60 }, reason: 'no version' })).statusCode).toBe(400);
  });

  it('refuses a change by a user without config.manage', async () => {
    const res = await send('PUT', 'rate_limit.search', { value: { limit: 5, windowSeconds: 60 }, expectedVersion: 1, reason: 'not allowed' }, ['managing_editor']);
    expect(res.statusCode).toBe(403);
    expect((await row('rate_limit.search')).version).toBe(1);
  });
});
