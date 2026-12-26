import Link from 'next/link';
import { ResetForm } from '@/components/sign-in/SignInForms';

export const dynamic = 'force-dynamic';

export default function ResetPasswordPage() {
  return (
    <main className="mx-auto mt-16 w-full max-w-sm space-y-6 px-4">
      <h1 className="text-xl font-semibold">Choose a new password</h1>
      <p className="text-sm text-muted">Every sign-in of your account ends when you change it. Your authenticator app stays as it is.</p>
      <ResetForm />
      <p className="text-sm"><Link href="/sign-in" className="underline">Back to sign in</Link></p>
    </main>
  );
}
