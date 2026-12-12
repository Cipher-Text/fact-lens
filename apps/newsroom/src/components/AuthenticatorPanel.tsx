'use client';

import { useState, useTransition } from 'react';
import type { MfaEnrolment, MfaStatus, RecoveryCodes } from '@fact-lens/contracts';
import { bff } from '@/lib/client';
import { submitWith } from '@/lib/form';
import { endSessionAndLeave } from '@/lib/sign-out';
import { QrCode } from './QrCode';
import { Badge, buttonClass, Field, inputClass, Notice } from './ui';

type Failure = { message: string; issues: string[] } | null;

/**
 * A person's own authenticator app: whether it is on, turning it on (secret, first code, recovery codes shown once) and
 * turning it off where the policy lets people choose (password and a code). Each change ends every sign-in of the
 * account on the server, so the panel finishes by signing this browser out.
 */
export function AuthenticatorPanel({ status }: { status: MfaStatus }) {
  const [error, setError] = useState<Failure>(null);
  const [pending, start] = useTransition();
  const [setup, setSetup] = useState<MfaEnrolment | null>(null);
  const [codes, setCodes] = useState<{ list: string[]; endsSession: boolean } | null>(null);
  const [renewing, setRenewing] = useState(false);
  const [turningOff, setTurningOff] = useState(false);
  const fail = (res: { message: string; issues: string[] }) => setError({ message: res.message, issues: res.issues });

  if (codes) {
    return (
      <div className="max-w-md space-y-3" role="status">
        <p className="text-sm font-medium">{codes.endsSession ? 'The authenticator app is on. Save these recovery codes now.' : 'Your new recovery codes. Save them now.'}</p>
        <p className="text-sm text-muted">
          Each works once, in place of a code from the app. They are shown only now.
          {codes.endsSession ? ' Your sign-ins have ended, so you sign in again next.' : ' The old codes no longer work.'}
        </p>
        <ul className="grid grid-cols-2 gap-1 rounded border border-line bg-panel p-3 font-mono text-sm">{codes.list.map((c) => <li key={c}>{c}</li>)}</ul>
        {codes.endsSession
          ? <button type="button" className={buttonClass('primary')} onClick={() => void endSessionAndLeave()}>I saved them, sign in again</button>
          : <button type="button" className={buttonClass('primary')} onClick={() => { setCodes(null); setRenewing(false); }}>I saved them</button>}
      </div>
    );
  }

  if (setup) {
    const grouped = setup.secret.match(/.{1,4}/g)?.join(' ') ?? setup.secret;
    return (
      <form className="max-w-md space-y-3" onSubmit={submitWith((form) => {
        setError(null);
        start(async () => {
          const res = await bff<RecoveryCodes>('POST', 'me/mfa/confirm', { code: String(form.get('code') ?? '').trim() });
          if (!res.ok) return fail(res);
          setCodes({ list: res.data.recoveryCodes, endsSession: true });
        });
      })}>
        <p className="text-sm">Open your authenticator app, add an account, and scan this code. Or enter the key by hand, or open the link on your phone.</p>
        <QrCode value={setup.otpauthUrl} label="QR code for your authenticator app. The same key is written below." />
        <p className="break-all rounded border border-line bg-panel px-3 py-2 font-mono text-sm">{grouped}</p>
        <p className="text-sm"><a className="underline" href={setup.otpauthUrl}>Open in an authenticator app</a></p>
        <Field label="The six-digit code the app shows now">
          <input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" className={inputClass} />
        </Field>
        <div className="flex gap-2">
          <button type="submit" disabled={pending} className={buttonClass('primary')}>Confirm</button>
          <button type="button" className={buttonClass()} onClick={() => { setSetup(null); setError(null); }}>Cancel</button>
        </div>
        {error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
      </form>
    );
  }

  return (
    <div className="max-w-md space-y-3">
      <p className="flex items-center gap-2 text-sm">
        <span>Authenticator app</span>
        <Badge tone={status.enabled ? 'good' : 'warn'}>{status.enabled ? 'On' : 'Off'}</Badge>
      </p>
      {!status.enabled ? (
        <>
          <p className="text-sm text-muted">
            With the app on, you sign in with a code as well as your password. Publishing, configuration and account administration need it.
          </p>
          <button type="button" disabled={pending} className={buttonClass('primary')} onClick={() => {
            setError(null);
            start(async () => {
              const res = await bff<MfaEnrolment>('POST', 'me/mfa/enrol');
              if (!res.ok) return fail(res);
              setSetup(res.data);
            });
          }}>Turn on</button>
        </>
      ) : renewing ? (
        <form className="space-y-3" onSubmit={submitWith((form) => {
          setError(null);
          start(async () => {
            const res = await bff<RecoveryCodes>('POST', 'me/mfa/recovery-codes', { currentPassword: String(form.get('currentPassword') ?? ''), code: String(form.get('code') ?? '').trim() });
            if (!res.ok) return fail(res);
            setCodes({ list: res.data.recoveryCodes, endsSession: false });
          });
        })}>
          <Field label="Current password"><input name="currentPassword" type="password" required maxLength={256} autoComplete="current-password" className={inputClass} /></Field>
          <Field label="A code from the app" hint="Six digits. The old recovery codes stop working.">
            <input name="code" required inputMode="numeric" maxLength={9} autoComplete="one-time-code" className={inputClass} />
          </Field>
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className={buttonClass('primary')}>Make new codes</button>
            <button type="button" className={buttonClass()} onClick={() => { setRenewing(false); setError(null); }}>Cancel</button>
          </div>
          {error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
        </form>
      ) : status.canTurnOff ? (
        turningOff ? (
          <form className="space-y-3" onSubmit={submitWith((form) => {
            setError(null);
            start(async () => {
              const res = await bff('POST', 'me/mfa/disable', { currentPassword: String(form.get('currentPassword') ?? ''), code: String(form.get('code') ?? '').trim() });
              if (!res.ok) return fail(res);
              await endSessionAndLeave();
            });
          })}>
            <Field label="Current password"><input name="currentPassword" type="password" required maxLength={256} autoComplete="current-password" className={inputClass} /></Field>
            <Field label="A code from the app, or a recovery code" hint="Six digits, or a recovery code such as ab12-cd34.">
              <input name="code" required maxLength={9} autoComplete="one-time-code" className={inputClass} />
            </Field>
            <p className="text-sm text-muted">Turning it off ends every sign-in of your account. You sign in again with your password.</p>
            <div className="flex gap-2">
              <button type="submit" disabled={pending} className={buttonClass('danger')}>Turn off</button>
              <button type="button" className={buttonClass()} onClick={() => { setTurningOff(false); setError(null); }}>Cancel</button>
            </div>
            {error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
          </form>
        ) : (
          <button type="button" className={buttonClass('danger')} onClick={() => setTurningOff(true)}>Turn off…</button>
        )
      ) : (
        <p className="text-sm text-muted">The authenticator app is required for everyone here, so it cannot be turned off.</p>
      )}
      {status.enabled && !renewing && !turningOff ? (
        <div>
          <button type="button" className={buttonClass()} onClick={() => { setRenewing(true); setError(null); }}>New recovery codes</button>
        </div>
      ) : null}
      {!setup && !turningOff && !renewing && error ? <Notice kind="error" message={error.message} issues={error.issues} /> : null}
    </div>
  );
}
