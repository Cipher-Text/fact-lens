'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { OwnSession } from '@fact-lens/contracts';
import { announce } from '@/lib/announce';
import { deviceLabel } from '@/lib/account';
import { bff } from '@/lib/client';
import { formatDateTime } from '@/lib/format';
import { submitWith } from '@/lib/form';
import { Confirm } from './ConfirmButton';
import { buttonClass, Field, inputClass, Notice } from './ui';

type Failure = { message: string; issues: string[] } | null;

/** The display name: the one thing on the profile a person may change. It appears on news items, revisions and comments. */
export function DisplayNameForm({ name }: { name: string }) {
  const router = useRouter();
  const [error, setError] = useState<Failure>(null);
  const [pending, start] = useTransition();
  return (
    <form className="flex max-w-md flex-wrap items-end gap-2" onSubmit={submitWith((form) => {
      const displayName = String(form.get('displayName') ?? '').trim();
      if (displayName === name) return setError({ message: 'That is already your name.', issues: [] });
      setError(null);
      start(async () => {
        const res = await bff('PUT', 'me/profile', { displayName });
        if (!res.ok) { announce(`Not saved: ${res.message}`, 'error'); return setError({ message: res.message, issues: res.issues }); }
        announce('Name saved');
        router.refresh();
      });
    })}>
      <div className="min-w-[14rem] flex-1">
        <Field label="Display name" hint="Shown to your colleagues on news items, revisions and comments.">
          <input name="displayName" defaultValue={name} required maxLength={200} autoComplete="name" className={inputClass} />
        </Field>
      </div>
      <button type="submit" disabled={pending} className={buttonClass('primary')}>Save name</button>
      {error ? <div className="basis-full"><Notice kind="error" message={error.message} issues={error.issues} /></div> : null}
    </form>
  );
}

/** Where the person is signed in. Another sign-in can be ended from here; the one in use is ended by Sign out. */
export function SessionList({ sessions }: { sessions: OwnSession[] }) {
  const router = useRouter();
  const [error, setError] = useState<Failure>(null);
  const [pending, start] = useTransition();
  const others = sessions.filter((s) => !s.current);

  const run = (path: string, method: 'DELETE' | 'POST', done: string) => {
    setError(null);
    start(async () => {
      const res = await bff(method, path);
      if (!res.ok) { announce(`Not done: ${res.message}`, 'error'); return setError({ message: res.message, issues: res.issues }); }
      announce(done);
      router.refresh();
    });
  };

  return (
    <div className="space-y-3">
      <ul className="divide-y divide-line rounded-lg border border-line">
        {sessions.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-3 py-2.5 text-sm">
            <div>
              <div className="flex flex-wrap items-center gap-2 font-medium">
                {deviceLabel(s.device)}
                {s.current ? <span className="pill pill-ready">This device</span> : null}
                {!s.secondFactor ? <span className="pill pill-check">Password only</span> : null}
              </div>
              <div className="text-xs text-muted">Signed in {formatDateTime(s.createdAt)} · last active {formatDateTime(s.lastUsedAt)} · ends {formatDateTime(s.expiresAt)}</div>
            </div>
            {!s.current ? (
              <Confirm title="Sign out this device?" message={`${deviceLabel(s.device)} is signed out at once and must sign in again.`} confirmLabel="Sign out device"
                onConfirm={() => run(`me/sessions/${s.id}`, 'DELETE', 'Device signed out')}>
                {(ask) => <button type="button" disabled={pending} onClick={ask} className={buttonClass()}>Sign out</button>}
              </Confirm>
            ) : null}
          </li>
        ))}
      </ul>
      {others.length > 0 ? (
        <Confirm title="Sign out everywhere else?" message={`${others.length} other sign-in${others.length === 1 ? '' : 's'} end at once. This device stays signed in.`} confirmLabel="Sign out the others"
          onConfirm={() => run('me/sessions/revoke-others', 'POST', 'Other devices signed out')}>
          {(ask) => <button type="button" disabled={pending} onClick={ask} className={buttonClass('danger')}>Sign out everywhere else</button>}
        </Confirm>
      ) : <p className="text-sm text-muted">No other device is signed in.</p>}
      {error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
    </div>
  );
}
