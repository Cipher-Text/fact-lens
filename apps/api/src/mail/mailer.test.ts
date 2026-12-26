import { describe, expect, it } from 'vitest';
import { resendMailer } from './mailer';

const mail = { to: 'person@example.org', subject: 'Hello', text: 'A link' };

describe('resend mailer', () => {
  it('posts a plain-text message with the key as a bearer token', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const request = (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response('{}', { status: 200 }); }) as unknown as typeof fetch;
    await resendMailer('re_test', 'Fact Lens <no-reply@mail.example.org>', request).send(mail);
    expect(calls[0]!.url).toBe('https://api.resend.com/emails');
    expect((calls[0]!.init.headers as Record<string, string>).authorization).toBe('Bearer re_test');
    expect(JSON.parse(String(calls[0]!.init.body))).toEqual({ from: 'Fact Lens <no-reply@mail.example.org>', to: [mail.to], subject: mail.subject, text: mail.text });
  });

  it('fails without repeating the address, the text or the key', async () => {
    const request = (async () => new Response('person@example.org is not allowed', { status: 403 })) as unknown as typeof fetch;
    await expect(resendMailer('re_secret', 'a@b.org', request).send(mail)).rejects.toThrow(/^The email service answered 403$/);
  });
});
