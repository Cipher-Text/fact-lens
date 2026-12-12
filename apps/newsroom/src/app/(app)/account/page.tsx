import { mfaStatusSchema } from '@fact-lens/contracts';
import { AuthenticatorPanel } from '@/components/AuthenticatorPanel';
import { OwnPasswordForm } from '@/components/OwnPasswordForm';
import { Panel } from '@/components/ui';
import { ApiError, api } from '@/lib/current';

export const metadata = { title: 'Your account' };

export default async function AccountPage() {
  // Accounts that sign in elsewhere (an external identity, a development token) have no authenticator here.
  // Only an API answer is handled here; a redirect to sign-in (thrown by api) must pass through.
  const status = await api('/me/mfa', mfaStatusSchema, { returnTo: '/account' }).catch((err: unknown) => {
    if (err instanceof ApiError) return null;
    throw err;
  });
  return (
    <div className="max-w-4xl space-y-6">
      <header>
        <h1 className="text-xl font-semibold">Your account</h1>
        <p className="mt-1 text-sm text-muted">
          Changing your password, or turning the authenticator app on or off, ends every sign-in of your account, this one included. You sign in again afterwards.
        </p>
      </header>
      {status ? (
        <Panel title="Authenticator app" id="mfa-h">
          <AuthenticatorPanel status={status} />
        </Panel>
      ) : null}
      <Panel title="Change your password" id="password-h">
        <OwnPasswordForm />
      </Panel>
    </div>
  );
}
