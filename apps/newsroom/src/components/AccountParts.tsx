'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import type { Account, Invitation, MfaPolicy, RoleOption } from '@fact-lens/contracts';
import { announce } from '@/lib/announce';
import { bff } from '@/lib/client';
import { formatDateTime } from '@/lib/format';
import { submitWith } from '@/lib/form';
import { Badge, buttonClass, Field, inputClass, Notice } from './ui';
import { useConfirm } from './Confirm';

type Failure = { message: string; issues: string[] } | null;

/** The role keys ticked in a form. */
const chosenRoles = (form: FormData) => form.getAll('role').map(String);

/** One checkbox per role that exists, with the ones in `selected` ticked. */
function RolePicker({ roles, selected }: { roles: RoleOption[]; selected: string[] }) {
  return (
    <fieldset className="space-y-1">
      <legend className="text-sm font-medium">Roles</legend>
      <div className="grid gap-1 sm:grid-cols-2">
        {roles.map((r) => (
          <label key={r.key} className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="role" value={r.key} defaultChecked={selected.includes(r.key)} />
            <span>{r.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Runs a request, shows its failure, refreshes the page on success. */
function useCall() {
  const router = useRouter();
  const [error, setError] = useState<Failure>(null);
  const [pending, start] = useTransition();
  const run = <T,>(method: 'POST' | 'PUT', path: string, body: unknown, done: (data: T) => void, saved = 'Saved') => {
    setError(null);
    start(async () => {
      const res = await bff<T>(method, path, body);
      if (!res.ok) {
        announce(`Not saved: ${res.message}`, 'error');
        return setError({ message: res.message, issues: res.issues });
      }
      done(res.data);
      announce(saved);
      router.refresh();
    });
  };
  return { error, pending, run };
}

/** The one-time link, shown once. It is not stored anywhere readable afterwards. */
function LinkBox({ invitation, onClose }: { invitation: Invitation; onClose: () => void }) {
  return (
    <div className="space-y-2 rounded-lg border border-line bg-bg p-3">
      <p className="text-sm font-medium">One-time link (shown only now)</p>
      <input readOnly value={invitation.link} aria-label="One-time link" className={inputClass} onFocus={(e) => e.currentTarget.select()} />
      <p className="text-xs text-muted">
        Valid until {formatDateTime(invitation.expiresAt)}. {invitation.emailed ? 'It was also emailed to the person.' : 'It was not emailed: pass it to the person in a safe way.'}
      </p>
      <button type="button" className={buttonClass()} onClick={onClose}>Done</button>
    </div>
  );
}

export function InviteForm({ roles }: { roles: RoleOption[] }) {
  const { error, pending, run } = useCall();
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  return (
    <div className="space-y-3">
      <form className="space-y-3" onSubmit={submitWith((form, el) => run<Invitation>('POST', 'accounts/invitations', {
        email: String(form.get('email') ?? '').trim(), displayName: String(form.get('displayName') ?? '').trim(), roleKeys: chosenRoles(form),
      }, (data) => { setInvitation(data); el.reset(); }, 'Invitation created'))}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Name"><input name="displayName" required maxLength={200} className={inputClass} /></Field>
          <Field label="Email"><input name="email" type="email" required maxLength={254} className={inputClass} /></Field>
        </div>
        <RolePicker roles={roles} selected={['reporter']} />
        <button type="submit" disabled={pending} className={buttonClass('primary')}>Create invitation</button>
        {error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
      </form>
      {invitation ? <LinkBox invitation={invitation} onClose={() => setInvitation(null)} /> : null}
    </div>
  );
}

const statusTone = { active: 'good', invited: 'info', disabled: 'neutral' } as const;

export function AccountRow({ account, self, roles, policy }: { account: Account; self: boolean; roles: RoleOption[]; policy: MfaPolicy }) {
  const { error, pending, run } = useCall();
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [invitation, setInvitation] = useState<Invitation | null>(null);
  const [showRoles, setShowRoles] = useState(false);
  const path = `accounts/${account.id}`;
  const lastSignIn = account.lastSignInAt ? formatDateTime(account.lastSignInAt) : 'never';
  return (
    <li className="rounded-lg border border-line bg-panel p-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0">
          <strong>{account.displayName}</strong>{self ? <span className="ml-1 text-xs text-muted">(you)</span> : null}
          <p className="text-sm text-muted">{account.email} · {account.roleKeys.join(', ') || 'no roles'} · last sign-in {lastSignIn}</p>
        </div>
        <Badge tone={statusTone[account.status]}>{account.status}</Badge>
        {!account.mfaConfirmed ? <Badge tone="warn">No authenticator app</Badge> : null}
        {account.lockedUntil && new Date(account.lockedUntil) > new Date() ? <Badge tone="warn">Locked</Badge> : null}
        {!self ? <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className={`${buttonClass()} ml-auto`}>{open ? 'Close' : 'Manage'}</button> : null}
      </div>
      {open && !self ? (
        <div className="mt-3 space-y-4 border-t border-line pt-3">
          <form className="space-y-2" onSubmit={submitWith((form, el) => run('PUT', `${path}/password`, { newPassword: String(form.get('newPassword') ?? '') }, () => el.reset(), 'Password set'))}>
            <Field label="Set a new password" hint="At least 12 characters. It ends this account's sign-ins and lifts a lock. Tell the person yourself; the app does not send it.">
              <input name="newPassword" type="password" required minLength={12} maxLength={256} autoComplete="new-password" className={inputClass} />
            </Field>
            <button type="submit" disabled={pending} className={buttonClass('primary')}>Set password</button>
          </form>
          <div className="flex flex-wrap gap-2">
            {account.status !== 'disabled' ? (
              <button type="button" disabled={pending} className={buttonClass('danger')}
                onClick={async () => { if (await confirm({ title: `Turn off ${account.displayName}?`, message: 'Their sign-ins end now. You can turn the account on again later.', confirmLabel: 'Turn off', danger: true })) run('PUT', `${path}/status`, { status: 'disabled' }, () => undefined); }}>Turn off</button>
            ) : (
              <button type="button" disabled={pending} className={buttonClass()} onClick={() => run('PUT', `${path}/status`, { status: 'active' }, () => undefined)}>Turn on</button>
            )}
            {account.status !== 'disabled' ? (
              <button type="button" disabled={pending} className={buttonClass()} onClick={async () => { if (await confirm({ title: `Make a new setup link for ${account.displayName}?`, message: 'Their sign-ins end now. Whoever opens the link can set a new password and authenticator app, so send it only to them.', confirmLabel: 'Make the link', danger: true })) run<Invitation>('POST', `${path}/invitation`, undefined, setInvitation, 'New link created'); }}>New setup link</button>
            ) : null}
            <button type="button" className={buttonClass()} onClick={() => setShowRoles(!showRoles)} aria-expanded={showRoles}>Change roles</button>
            {policy === 'optional' && account.mfaConfirmed ? (
              <button type="button" disabled={pending} className={buttonClass('danger')}
                onClick={async () => { if (await confirm({ title: `Remove the authenticator app of ${account.displayName}?`, message: 'Their sign-ins end now, and they can set a new one up after signing in.', confirmLabel: 'Remove authenticator', danger: true })) run('POST', `${path}/mfa/reset`, undefined, () => undefined, 'Authenticator removed'); }}>Reset authenticator</button>
            ) : null}
          </div>
          {showRoles ? (
            <form className="space-y-2" onSubmit={submitWith((form) => run('PUT', `${path}/roles`, { roleKeys: chosenRoles(form) }, () => setShowRoles(false), 'Roles saved'))}>
              <RolePicker roles={roles} selected={account.roleKeys} />
              <button type="submit" disabled={pending} className={buttonClass('primary')}>Save roles</button>
            </form>
          ) : null}
          {account.status === 'invited' ? <p className="text-sm text-muted">This account has not finished setting up. Make a new setup link and send it to the person.</p> : null}
          {invitation ? <LinkBox invitation={invitation} onClose={() => setInvitation(null)} /> : null}
          {error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
        </div>
      ) : null}
    </li>
  );
}

/** Whether the authenticator app is required for everyone or each person chooses. Changing it is audited. */
export function PolicyPanel({ policy }: { policy: MfaPolicy }) {
  const { error, pending, run } = useCall();
  const confirm = useConfirm();
  const next: MfaPolicy = policy === 'required' ? 'optional' : 'required';
  return (
    <div className="max-w-xl space-y-3">
      <p className="flex items-center gap-2 text-sm">
        <span>Authenticator app</span>
        <Badge tone={policy === 'required' ? 'good' : 'warn'}>{policy === 'required' ? 'Required for everyone' : 'Each person chooses'}</Badge>
      </p>
      <p className="text-sm text-muted">
        {policy === 'required'
          ? 'Everyone signs in with a password and a code. Switching to "each person chooses" lets people sign in with a password alone and turn the app on or off themselves.'
          : 'People without the app sign in with a password alone and cannot publish, change configuration or manage accounts until they turn it on. Switching to "required" is refused while any active account has no app yet.'}
      </p>
      <button type="button" disabled={pending} className={buttonClass(next === 'optional' ? 'danger' : 'primary')} onClick={async () => {
        const ask = next === 'optional'
          ? { title: 'Let each person choose?', message: 'People will be able to sign in with a password alone.', confirmLabel: 'Let each person choose', danger: true }
          : { title: 'Require the authenticator app for everyone?', message: 'Everyone must sign in with a code from their authenticator app.', confirmLabel: 'Require for everyone' };
        if (await confirm(ask)) run('PUT', 'accounts/policy', { policy: next }, () => undefined, 'Policy changed');
      }}>{next === 'optional' ? 'Let each person choose' : 'Require for everyone'}</button>
      {error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
    </div>
  );
}
