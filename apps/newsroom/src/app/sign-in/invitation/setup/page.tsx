import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { finishRecoveryCodes } from '../../actions';
import { QrCode } from '@/components/QrCode';
import { SetupForm } from '@/components/sign-in/SignInForms';
import { getEnv, isSecure } from '@/lib/env';
import { cookieNames, openSignInFlow } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function SetupPage() {
  const env = getEnv();
  const jar = await cookies();
  const flow = await openSignInFlow(jar.get(cookieNames(isSecure(env)).flow)?.value, env.SESSION_SECRET);
  if (!flow?.enrolmentToken || !flow.secret) redirect('/sign-in');
  const secret = flow.secret.match(/.{1,4}/g)?.join(' ') ?? flow.secret;
  return (
    <main className="mx-auto mt-16 w-full max-w-sm space-y-6 px-4">
      <h1 className="text-xl font-semibold">Add this account to your authenticator app</h1>
      <p className="text-sm">Open your authenticator app, add an account, and scan this code. Or enter the key by hand, or open the link on your phone.</p>
      {flow.otpauthUrl ? <QrCode value={flow.otpauthUrl} label="QR code for your authenticator app. The same key is written below." /> : null}
      <p className="break-all rounded border border-line bg-panel px-3 py-2 font-mono text-sm">{secret}</p>
      <p className="text-sm"><a className="underline" href={flow.otpauthUrl}>Open in an authenticator app</a></p>
      <SetupForm />
      {flow.mfaOptional ? (
        <form action={finishRecoveryCodes} className="space-y-2 border-t border-line pt-4">
          <p className="text-sm text-muted">The authenticator app is optional here. Your account is ready: you can sign in with your password now and turn the app on later from Your account.</p>
          <button type="submit" className="rounded-lg border border-line bg-panel px-3 py-1.5 text-sm font-medium">Skip for now</button>
        </form>
      ) : null}
    </main>
  );
}
