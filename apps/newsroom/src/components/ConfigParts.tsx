'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { bff } from '@/lib/client';
import { submitWith } from '@/lib/form';
import { buttonClass, Field, inputClass, Notice } from './ui';

/** Plain names for the limits the configuration screen lists. The API decides which keys may be edited. */
const LIMIT_LABELS: Record<string, string> = {
  'rate_limit.login': 'Sign-in attempts from one address',
  'rate_limit.search': 'Search requests from one address',
  'rate_limit.upload': 'Uploads from one account',
  'rate_limit.news_view_beacon': 'Article view counts from one address',
  'rate_limit.card_generation': 'Card requests from one account',
};

/** What the screen tells an editor beside a limit, when the limit has a floor. */
const LIMIT_HINTS: Record<string, string> = {
  'rate_limit.login': 'At most 20 attempts a minute from one address. A lower number tightens sign-in; a higher one is refused.',
};

/**
 * One rate limit: the number of requests and the window they are counted in. The version it was opened at is sent
 * back, so an edit from an old copy is refused rather than overwriting a newer change.
 */
export function RateLimitEditor({ configKey, version, limit, windowSeconds }: {
  configKey: string; version: number; limit: number; windowSeconds: number;
}) {
  const router = useRouter();
  const [error, setError] = useState<{ message: string; issues: string[] } | null>(null);
  const [pending, start] = useTransition();

  const save = (form: FormData, element: HTMLFormElement) => {
    setError(null);
    const body = {
      value: { limit: Number(form.get('limit')), windowSeconds: Number(form.get('windowSeconds')) },
      expectedVersion: version,
      reason: String(form.get('reason') ?? ''),
    };
    start(async () => {
      const res = await bff('PUT', `config/values/${configKey}`, body);
      if (!res.ok) {
        setError({ message: res.message, issues: res.issues });
        // A stale copy (409) refreshes the page so the next save uses the current version.
        if (res.status === 409) router.refresh();
        return;
      }
      element.reset();
      router.refresh();
    });
  };

  const label = LIMIT_LABELS[configKey] ?? configKey;
  const hint = LIMIT_HINTS[configKey];
  return (
    <li className="rounded-lg border border-line bg-panel p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium">{label}</span>
        <code className="text-xs text-muted">{configKey} · version {version}</code>
      </div>
      <p className="mt-1 text-sm text-muted">
        Now: {limit} {limit === 1 ? 'request' : 'requests'} per {windowSeconds} {windowSeconds === 1 ? 'second' : 'seconds'}.
        {hint ? ` ${hint}` : ''}
      </p>
      <form className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_2fr_auto] sm:items-end" onSubmit={submitWith(save)}>
        <Field label="Requests allowed">
          <input name="limit" type="number" inputMode="numeric" min={1} max={100000} step={1} required defaultValue={limit} className={inputClass} />
        </Field>
        <Field label="Per window (seconds)">
          <input name="windowSeconds" type="number" inputMode="numeric" min={1} max={86400} step={1} required defaultValue={windowSeconds} className={inputClass} />
        </Field>
        <Field label="Reason for the change">
          <input name="reason" required minLength={3} maxLength={500} className={inputClass} />
        </Field>
        <button type="submit" disabled={pending} className={buttonClass('primary')}>Save limit</button>
      </form>
      {error ? <div className="mt-2"><Notice kind="error" message={error.message} issues={error.issues} /></div> : null}
    </li>
  );
}
