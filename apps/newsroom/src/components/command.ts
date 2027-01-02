'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { announce } from '@/lib/announce';
import { bff } from '@/lib/client';

type Failure = { message: string; issues: string[] } | null;

export function useCommand() {
  const router = useRouter();
  const [error, setError] = useState<Failure>(null);
  const [pending, start] = useTransition();
  const run = (method: 'POST' | 'PUT' | 'DELETE', path: string, body: unknown, after?: () => void) => {
    setError(null);
    start(async () => {
      const res = await bff(method, path, body);
      if (!res.ok) {
        const message = res.reason === 'mfa_required' ? 'This step needs a sign-in with a second factor. Sign out and sign in again with MFA.' : res.message;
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

/** Datetime-local has no zone; the desk works in Dhaka time (UTC+6, no daylight saving). */
export const dhakaToIso = (local: string) => new Date(`${local}:00+06:00`).toISOString();
