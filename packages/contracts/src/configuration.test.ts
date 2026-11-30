import { describe, expect, it } from 'vitest';
import {
  aiUseCasePolicySchema, configurationUpdateSchema, configValueSchema, isEditableConfigKey, loginRateLimitSchema, rateLimitSchema,
} from './configuration';

describe('configuration floors (R1)', () => {
  it('refuses a rate limit that switches the limit off or makes the window meaningless', () => {
    expect(rateLimitSchema.safeParse({ limit: 0, windowSeconds: 60 }).success).toBe(false);
    expect(rateLimitSchema.safeParse({ limit: 10, windowSeconds: 0 }).success).toBe(false);
    expect(rateLimitSchema.safeParse({ limit: 100_001, windowSeconds: 60 }).success).toBe(false);
    expect(rateLimitSchema.safeParse({ limit: 10, windowSeconds: 86_401 }).success).toBe(false);
  });

  it('accepts every seeded rate limit value', () => {
    for (const value of [{ limit: 10, windowSeconds: 300 }, { limit: 5, windowSeconds: 3600 }, { limit: 120, windowSeconds: 60 }]) {
      expect(rateLimitSchema.safeParse(value).success).toBe(true);
    }
  });

  it('keeps the sign-in limit at or below 20 attempts a minute, and lets it be tightened', () => {
    expect(configValueSchema('rate_limit.login')).toBe(loginRateLimitSchema);
    expect(loginRateLimitSchema.safeParse({ limit: 20, windowSeconds: 60 }).success).toBe(true);
    expect(loginRateLimitSchema.safeParse({ limit: 100, windowSeconds: 300 }).success).toBe(true);
    expect(loginRateLimitSchema.safeParse({ limit: 2, windowSeconds: 60 }).success).toBe(true);
    expect(loginRateLimitSchema.safeParse({ limit: 21, windowSeconds: 60 }).success).toBe(false);
    expect(loginRateLimitSchema.safeParse({ limit: 101, windowSeconds: 300 }).success).toBe(false);
  });

  it('caps an AI budget and keeps it non-negative', () => {
    const base = { provider: 'gemini', model: null };
    expect(aiUseCasePolicySchema.safeParse({ ...base, monthlyBudgetUsd: 0 }).success).toBe(true);
    expect(aiUseCasePolicySchema.safeParse({ ...base, monthlyBudgetUsd: -1 }).success).toBe(false);
    expect(aiUseCasePolicySchema.safeParse({ ...base, monthlyBudgetUsd: 100_001 }).success).toBe(false);
  });

  it('lists only the rate limits that code reads as editable', () => {
    expect(isEditableConfigKey('rate_limit.search')).toBe(true);
    expect(isEditableConfigKey('rate_limit.card_generation')).toBe(true);
    expect(isEditableConfigKey('rate_limit.login')).toBe(true);
    expect(isEditableConfigKey('rate_limit.ai')).toBe(false);
    expect(isEditableConfigKey('rate_limit.ingestion')).toBe(false);
    expect(isEditableConfigKey('rate_limit.unknown')).toBe(false);
    expect(isEditableConfigKey('ai.use_case.unknown')).toBe(false);
    expect(isEditableConfigKey('ai.use_case.translation')).toBe(false);
    expect(isEditableConfigKey('workflow.transition_policy')).toBe(false);
    expect(isEditableConfigKey('retention.outbox')).toBe(false);
    expect(isEditableConfigKey('reading.words_per_minute')).toBe(false);
  });

  it('requires a value, an expected version and a reason', () => {
    expect(configurationUpdateSchema.safeParse({ value: { limit: 5, windowSeconds: 60 }, expectedVersion: 1, reason: 'load spike' }).success).toBe(true);
    expect(configurationUpdateSchema.safeParse({ value: {}, expectedVersion: 1 }).success).toBe(false);
    expect(configurationUpdateSchema.safeParse({ value: {}, expectedVersion: 0, reason: 'load spike' }).success).toBe(false);
    expect(configurationUpdateSchema.safeParse({ value: {}, expectedVersion: 1, reason: 'no' }).success).toBe(false);
  });

  it('gives an editable key its value schema', () => {
    expect(configValueSchema('rate_limit.ai')).toBe(rateLimitSchema);
    expect(configValueSchema('ai.use_case.summary')).toBe(aiUseCasePolicySchema);
  });
});
