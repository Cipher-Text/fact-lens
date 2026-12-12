import { OwnPasswordForm } from '@/components/OwnPasswordForm';
import { Panel } from '@/components/ui';

export const metadata = { title: 'Your account' };

export default function AccountPage() {
  return (
    <div className="max-w-4xl space-y-6">
      <header>
        <h1 className="text-xl font-semibold">Your account</h1>
        <p className="mt-1 text-sm text-muted">
          Changing your password ends every sign-in of your account, this one included. You sign in again with the new password and a code from your authenticator app.
        </p>
      </header>
      <Panel title="Change your password" id="password-h">
        <OwnPasswordForm />
      </Panel>
    </div>
  );
}
