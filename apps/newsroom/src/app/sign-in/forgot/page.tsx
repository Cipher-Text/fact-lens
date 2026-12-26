import Link from 'next/link';
import { ForgotForm } from '@/components/sign-in/SignInForms';

export const dynamic = 'force-dynamic';

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto mt-16 w-full max-w-sm space-y-6 px-4">
      <h1 className="text-xl font-semibold">Forgot your password?</h1>
      <p className="text-sm text-muted">We email you a link to choose a new one.</p>
      <ForgotForm />
      <p className="text-sm"><Link href="/sign-in" className="underline">Back to sign in</Link></p>
    </main>
  );
}
