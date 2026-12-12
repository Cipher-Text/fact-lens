import { accountActivitySchema, mfaStatusSchema, ownSessionSchema, profileSchema } from '@fact-lens/contracts';
import { z } from 'zod';
import { AuthenticatorPanel } from '@/components/AuthenticatorPanel';
import { OwnPasswordForm } from '@/components/OwnPasswordForm';
import { DisplayNameForm, SessionList } from '@/components/ProfileParts';
import { Empty, Panel } from '@/components/ui';
import { describeAccess, describeActivity, isWarning } from '@/lib/account';
import { ApiError, api } from '@/lib/current';
import { formatDateTime } from '@/lib/format';

export const metadata = { title: 'Your account' };

/** Only an API answer is handled here; a redirect to sign-in (thrown by api) must pass through. */
const orNull = <T,>(promise: Promise<T>) => promise.catch((err: unknown) => {
  if (err instanceof ApiError) return null;
  throw err;
});

export default async function AccountPage() {
  // Accounts that sign in elsewhere (an external identity, a development token) have none of this here.
  const [status, profile, sessions, activity] = await Promise.all([
    orNull(api('/me/mfa', mfaStatusSchema, { returnTo: '/account' })),
    orNull(api('/me/profile', profileSchema, { returnTo: '/account' })),
    orNull(api('/me/sessions', z.array(ownSessionSchema), { returnTo: '/account' })),
    orNull(api('/me/activity', z.array(accountActivitySchema), { returnTo: '/account' })),
  ]);
  const access = profile ? describeAccess(profile.capabilities) : [];
  return (
    <div className="max-w-4xl space-y-6">
      <header>
        <h1 className="text-xl font-semibold">Your account</h1>
        <p className="mt-1 text-sm text-muted">
          Changing your password, or turning the authenticator app on or off, ends every sign-in of your account, this one included. You sign in again afterwards.
        </p>
      </header>

      {profile ? (
        <Panel title="Profile" id="profile-h">
          <div className="space-y-4">
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div><dt className="text-xs text-muted">Email</dt><dd className="font-medium">{profile.email}</dd></div>
              <div><dt className="text-xs text-muted">Roles</dt><dd className="font-medium">{profile.roles.join(', ') || 'No role'}</dd></div>
              <div><dt className="text-xs text-muted">Account created</dt><dd>{formatDateTime(profile.createdAt)}</dd></div>
              <div><dt className="text-xs text-muted">Last sign-in</dt><dd>{formatDateTime(profile.lastSignInAt)}</dd></div>
            </dl>
            <div>
              <h3 className="mb-1 text-sm font-medium">What you can do</h3>
              {access.length === 0 ? <Empty>Nothing yet. Ask an administrator for a role.</Empty> : (
                <ul className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">{access.map((a) => <li key={a} className="flex gap-2"><span aria-hidden className="text-muted">✓</span>{a}</li>)}</ul>
              )}
            </div>
            <DisplayNameForm name={profile.displayName} />
          </div>
        </Panel>
      ) : null}

      {status ? (
        <Panel title="Authenticator app" id="mfa-h">
          <AuthenticatorPanel status={status} />
        </Panel>
      ) : null}

      <Panel title="Change your password" id="password-h">
        <OwnPasswordForm />
      </Panel>

      {sessions ? (
        <Panel title="Where you are signed in" id="sessions-h">
          <SessionList sessions={sessions} />
        </Panel>
      ) : null}

      {activity ? (
        <Panel title="Recent activity" id="activity-h">
          {activity.length === 0 ? <Empty>Nothing yet.</Empty> : (
            <>
              <ul className="divide-y divide-line text-sm">
                {activity.map((e, i) => (
                  <li key={`${e.at}-${i}`} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
                    <span className={isWarning(e.action) ? 'font-medium text-danger' : ''}>{isWarning(e.action) ? '⚠ ' : ''}{describeActivity(e)}</span>
                    <span className="text-xs text-muted">{formatDateTime(e.at)}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-xs text-muted">If you see a failed attempt or a change you did not make, change your password and sign out everywhere else.</p>
            </>
          )}
        </Panel>
      ) : null}
    </div>
  );
}
