import { Body, Controller, Get, HttpCode, Inject, Optional, Post, Req, Res } from '@nestjs/common';
import { devSignInSchema, mfaVerifySchema, passwordResetConfirmSchema, passwordResetRequestSchema, recoverySignInSchema, signInSchema, type DevAccount, type SignInResult, type SignedIn } from '@fact-lens/contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { Public } from './decorators';
import { parse } from '../common/http';
import { limiterAddress, TRUST_PROXY } from '../common/reader-address';
import { PasswordResetService } from './password-reset.service';
import { SignInService, type Issued } from './sign-in.service';
import { REFRESH_COOKIE, SESSION_SECONDS, sessionSecondsOf, type SignInOptions, SIGNIN_OPTIONS } from './sign-in.options';

/** The refresh cookie: HTTP-only, same-site, and only on the auth paths. Secure when the site runs over HTTPS. */
function setRefreshCookie(reply: FastifyReply, token: string, sessionEndsAt: number | undefined, secure: boolean, fallbackSeconds: number): void {
  const maxAge = sessionEndsAt ? Math.max(0, Math.floor((sessionEndsAt - Date.now()) / 1000)) : fallbackSeconds;
  const parts = [`${REFRESH_COOKIE}=${token}`, 'Path=/auth', 'HttpOnly', 'SameSite=Strict', `Max-Age=${maxAge}`];
  if (secure) parts.push('Secure');
  void reply.header('set-cookie', parts.join('; '));
}

function clearRefreshCookie(reply: FastifyReply, secure: boolean): void {
  const parts = [`${REFRESH_COOKIE}=`, 'Path=/auth', 'HttpOnly', 'SameSite=Strict', 'Max-Age=0'];
  if (secure) parts.push('Secure');
  void reply.header('set-cookie', parts.join('; '));
}

/** The value of one cookie from a Cookie header, or null. */
export function readCookie(header: string | undefined, name: string): string | null {
  if (!header) return null;
  for (const part of header.split(';')) {
    const [key, ...value] = part.trim().split('=');
    if (key === name && value.length > 0) return value.join('=');
  }
  return null;
}

/**
 * The browser of the person signing in. The newsroom is in front of this API, so its own User-Agent says nothing;
 * it forwards the person's in `x-newsroom-user-agent`.
 */
const deviceOf = (req: FastifyRequest): string | null => {
  const forwarded = req.headers['x-newsroom-user-agent'];
  return typeof forwarded === 'string' ? forwarded : null;
};

/**
 * Sign-in endpoints (ADR-046, step A4). Each one is public: it is how a person becomes signed in. Responses are never
 * cached, and the refresh token only ever travels in its HTTP-only cookie, never in a body.
 */
@Public()
@Controller('auth')
export class SignInController {
  constructor(
    @Inject(SignInService) private readonly signIn: SignInService,
    @Inject(SIGNIN_OPTIONS) private readonly options: SignInOptions | null,
    @Inject(PasswordResetService) private readonly reset: PasswordResetService,
    @Optional() @Inject(TRUST_PROXY) private readonly trustProxy: boolean = false,
  ) {}

  /** The password step. */
  @Post('sign-in')
  @HttpCode(200)
  async password(@Body() body: unknown, @Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply): Promise<SignInResult> {
    const input = parse(signInSchema, body);
    return this.finish(await this.signIn.signIn(input.email, input.password, limiterAddress(req, this.trustProxy), deviceOf(req)), reply);
  }

  /** Asks for a reset link by email. The same answer whether or not the address has an account. */
  @Post('password-reset')
  @HttpCode(202)
  async requestReset(@Body() body: unknown, @Req() req: FastifyRequest): Promise<void> {
    await this.reset.request(parse(passwordResetRequestSchema, body).email, limiterAddress(req, this.trustProxy));
  }

  /** Sets a new password from the emailed link. */
  @Post('password-reset/confirm')
  @HttpCode(204)
  async confirmReset(@Body() body: unknown, @Req() req: FastifyRequest): Promise<void> {
    const input = parse(passwordResetConfirmSchema, body);
    await this.reset.confirm(input.token, input.password, limiterAddress(req, this.trustProxy));
  }

  /** Development only (ADR-064): the dev accounts the newsroom lists on its sign-in page. 404 unless DEV_QUICK_LOGIN is on. */
  @Get('dev/users')
  async devUsers(): Promise<DevAccount[]> {
    return this.signIn.devAccounts();
  }

  /** Development only (ADR-064): signs in as a dev account without a password or a code. 404 unless DEV_QUICK_LOGIN is on. */
  @Post('dev/sign-in')
  @HttpCode(200)
  async devSignInRoute(@Body() body: unknown, @Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply): Promise<SignedIn> {
    const input = parse(devSignInSchema, body);
    return this.finish(await this.signIn.devSignIn(input.email, limiterAddress(req, this.trustProxy), deviceOf(req)), reply);
  }

  /** The code step: an authenticator-app code. */
  @Post('mfa')
  @HttpCode(200)
  async code(@Body() body: unknown, @Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply): Promise<SignedIn> {
    const input = parse(mfaVerifySchema, body);
    return this.finish(await this.signIn.verifyAuthenticatorCode(input.challengeToken, input.code, limiterAddress(req, this.trustProxy), deviceOf(req)), reply);
  }

  /** The code step with a recovery code, which works once. */
  @Post('mfa/recovery')
  @HttpCode(200)
  async recovery(@Body() body: unknown, @Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply): Promise<SignedIn> {
    const input = parse(recoverySignInSchema, body);
    return this.finish(await this.signIn.verifyRecoveryCode(input.challengeToken, input.recoveryCode, limiterAddress(req, this.trustProxy), deviceOf(req)), reply);
  }

  /** A new access token and a new refresh token, from the refresh cookie. */
  @Post('refresh')
  @HttpCode(200)
  async refresh(@Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply): Promise<SignedIn> {
    const token = readCookie(req.headers.cookie, REFRESH_COOKIE);
    return this.finish(await this.signIn.refresh(token, limiterAddress(req, this.trustProxy)), reply);
  }

  /** Ends the sign-in. Always clears the cookie, so the browser forgets it even if the sign-in was already over. */
  @Post('sign-out')
  @HttpCode(204)
  async logout(@Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply): Promise<void> {
    await this.signIn.signOut(readCookie(req.headers.cookie, REFRESH_COOKIE));
    clearRefreshCookie(reply, this.options?.secureCookies ?? false);
  }

  private finish<T extends SignInResult | SignedIn>(issued: Issued<T>, reply: FastifyReply): T {
    void reply.header('cache-control', 'no-store');
    if (issued.refreshToken) setRefreshCookie(reply, issued.refreshToken, issued.sessionEndsAt, this.options?.secureCookies ?? false, this.options ? sessionSecondsOf(this.options) : SESSION_SECONDS);
    return issued.body;
  }
}
