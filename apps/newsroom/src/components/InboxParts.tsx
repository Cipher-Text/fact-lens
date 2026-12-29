'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Feed } from '@fact-lens/contracts';
import { announce } from '@/lib/announce';
import { bff } from '@/lib/client';
import { formatDateTime } from '@/lib/format';
import { submitWith } from '@/lib/form';
import { Badge, buttonClass, Field, inputClass, Notice } from './ui';
import { useConfirm } from './Confirm';

type Failure = { message: string; issues: string[] } | null;

function useCommand() {
  const router = useRouter();
  const [error, setError] = useState<Failure>(null);
  const [pending, start] = useTransition();
  const run = (method: 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown, after?: () => void) => {
    setError(null);
    start(async () => {
      const res = await bff(method, path, body);
      if (!res.ok) {
        const message = res.reason === 'mfa_required' ? 'This step needs a sign-in with a second factor.' : res.message;
        announce(`Not saved: ${message}`, 'error');
        return setError({ message, issues: res.issues });
      }
      after?.();
      announce('Saved');
      router.refresh();
    });
  };
  return { error, pending, run };
}

const statusBadge = (f: Feed) =>
  f.lastStatus === 'error' ? <Badge tone="bad">Failed</Badge>
    : f.lastStatus === 'ok' || f.lastStatus === 'not_modified' ? <Badge tone="good">Working</Badge>
    : <Badge>Not fetched yet</Badge>;

/** The approved feeds and how they are doing. Administrators add, pause and remove them. */
export function FeedManager({ feeds, canManage }: { feeds: Feed[]; canManage: boolean }) {
  const confirm = useConfirm();
  const { error, pending, run } = useCommand();
  return (
    <div className="space-y-3">
      {feeds.length === 0 ? <p className="text-sm text-muted">No feeds yet.{canManage ? ' Add one below.' : ' An administrator adds them.'}</p> : (
        <ul className="space-y-2">
          {feeds.map((f) => (
            <li key={f.id} className="rounded-lg border border-line p-2 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <strong>{f.name}</strong>
                {statusBadge(f)}
                {!f.active ? <Badge>Paused</Badge> : null}
                {f.newCount > 0 ? <Badge tone="info">{`${f.newCount} new`}</Badge> : null}
              </div>
              <p className="mt-0.5 break-all text-xs text-muted">{f.url}</p>
              <p className="text-xs text-muted">
                Every {f.pollMinutes} min · {f.lastFetchedAt ? `last fetched ${formatDateTime(f.lastFetchedAt)}` : 'not fetched yet'}
              </p>
              {f.lastStatus === 'error' && f.lastError ? <p role="alert" className="mt-1 text-xs text-danger">{f.lastError}</p> : null}
              {canManage ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" disabled={pending} onClick={() => run('PUT', `feeds/${f.id}`, { active: !f.active })} className={buttonClass()}>{f.active ? 'Pause' : 'Resume'}</button>
                  <button type="button" disabled={pending} className={buttonClass('danger')}
                    onClick={async () => { if (await confirm({ title: `Remove ${f.name}?`, message: 'The feed and everything it brought into the inbox are removed.', confirmLabel: 'Remove feed', danger: true })) run('DELETE', `feeds/${f.id}`); }}>Remove</button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {canManage ? (
        <details>
          <summary className="cursor-pointer text-sm font-medium">Add a feed</summary>
          <form className="mt-3 space-y-3" onSubmit={submitWith((form, el) => run('POST', 'feeds', {
            name: String(form.get('name') ?? '').trim(), url: String(form.get('url') ?? '').trim(), pollMinutes: Number(form.get('pollMinutes')) || 15,
          }, () => el.reset()))}>
            <Field label="Name"><input name="name" required maxLength={120} className={inputClass} /></Field>
            <Field label="Feed address" hint="The RSS or Atom address. Only feeds added here are ever fetched.">
              <input name="url" type="url" required placeholder="https://example.com/rss.xml" className={inputClass} />
            </Field>
            <Field label="Check every (minutes)"><input name="pollMinutes" type="number" min={5} max={1440} defaultValue={15} className={inputClass} /></Field>
            <button type="submit" disabled={pending} className={buttonClass('primary')}>Add feed</button>
          </form>
        </details>
      ) : null}
      {error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
    </div>
  );
}
