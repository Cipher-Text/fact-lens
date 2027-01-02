import type { ApiEnv } from '@fact-lens/config';

/** One plain-text message. No HTML: a name typed by a person can never become markup or a disguised link. */
export interface Mail {
  to: string;
  subject: string;
  text: string;
  /** The email service sends one message per key, for a day, so a retried job does not send twice. */
  idempotencyKey?: string;
}

export interface Mailer {
  send(mail: Mail): Promise<void>;
}

export const MAILER = Symbol('MAILER');

const RESEND_URL = 'https://api.resend.com/emails';

/** Sends through Resend (ADR-063). The errors carry only the status: never the address, the text or the key. */
export function resendMailer(apiKey: string, from: string, request: typeof fetch = fetch): Mailer {
  return {
    async send(mail) {
      const response = await request(RESEND_URL, {
        method: 'POST',
        headers: {
          authorization: `Bearer ${apiKey}`, 'content-type': 'application/json',
          ...(mail.idempotencyKey ? { 'idempotency-key': mail.idempotencyKey } : {}),
        },
        body: JSON.stringify({ from, to: [mail.to], subject: mail.subject, text: mail.text }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!response.ok) throw new Error(`The email service answered ${response.status}`);
    },
  };
}

/** Null when no email service is configured: links are then copied by hand. */
export const mailerFromEnv = (env: ApiEnv): Mailer | null =>
  env.RESEND_API_KEY && env.MAIL_FROM ? resendMailer(env.RESEND_API_KEY, env.MAIL_FROM) : null;
