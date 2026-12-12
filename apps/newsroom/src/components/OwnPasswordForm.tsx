'use client';

import { useState, useTransition } from 'react';
import { bff } from '@/lib/client';
import { submitWith } from '@/lib/form';
import { buttonClass, Field, inputClass, Notice } from './ui';

type Failure = { message: string; issues: string[] } | null;

/** Changes the signed-in person's own password. Every sign-in ends afterwards, so the form signs this one out too. */
export function OwnPasswordForm() {
  const [error, setError] = useState<Failure>(null);
  const [pending, start] = useTransition();
  return (
    <form className="max-w-md space-y-3" onSubmit={submitWith((form) => {
      const currentPassword = String(form.get('currentPassword') ?? '');
      const newPassword = String(form.get('newPassword') ?? '');
      if (newPassword !== String(form.get('confirm') ?? '')) return setError({ message: 'The two new passwords are not the same.', issues: [] });
      setError(null);
      start(async () => {
        const res = await bff('PUT', 'me/password', { currentPassword, newPassword });
        if (!res.ok) return setError({ message: res.message, issues: res.issues });
        // The sign-in is over on the server; sign out here too so the cookie goes, then show the signed-out page.
        await fetch('/auth/logout', { method: 'POST', redirect: 'manual' }).catch(() => undefined);
        // A full page load on purpose: the signed-out page is outside the app's own navigation.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign('/signed-out');
      });
    })}>
      <Field label="Current password"><input name="currentPassword" type="password" required maxLength={256} autoComplete="current-password" className={inputClass} /></Field>
      <Field label="New password" hint="At least 12 characters, and not a common password.">
        <input name="newPassword" type="password" required minLength={12} maxLength={256} autoComplete="new-password" className={inputClass} />
      </Field>
      <Field label="New password again"><input name="confirm" type="password" required minLength={12} maxLength={256} autoComplete="new-password" className={inputClass} /></Field>
      <button type="submit" disabled={pending} className={buttonClass('primary')}>Change password</button>
      {error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
    </form>
  );
}
