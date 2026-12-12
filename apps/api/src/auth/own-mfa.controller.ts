import { Body, Controller, Get, HttpCode, Inject, Optional, Post, Req } from '@nestjs/common';
import { mfaConfirmSchema, mfaDisableSchema, type MfaEnrolment, type MfaStatus, type Principal, type RecoveryCodes } from '@fact-lens/contracts';
import type { FastifyRequest } from 'fastify';
import { actorOf, parse } from '../common/http';
import { limiterAddress, TRUST_PROXY } from '../common/reader-address';
import { AccountsService } from './accounts.service';
import { CurrentPrincipal } from './decorators';
import { SignInService } from './sign-in.service';

/**
 * A person's own authenticator app: whether it is on, turning it on, and turning it off where the policy lets people
 * choose. Any signed-in account may call these on itself. The steps that take a secret are rate limited per address like
 * sign-in, and a wrong proof counts towards the account lockout. Every step that changes it ends the account's sign-ins.
 */
@Controller('me/mfa')
export class OwnMfaController {
  constructor(
    @Inject(AccountsService) private readonly accounts: AccountsService,
    @Inject(SignInService) private readonly signIn: SignInService,
    @Optional() @Inject(TRUST_PROXY) private readonly trustProxy: boolean = false,
  ) {}

  @Get()
  status(@CurrentPrincipal() p: Principal): Promise<MfaStatus> {
    return this.accounts.mfaStatus(p.subject);
  }

  /** Starts turning it on: returns the secret and the otpauth address for the app. Nothing changes until a code confirms it. */
  @Post('enrol')
  @HttpCode(200)
  async enrol(@CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<MfaEnrolment> {
    await this.signIn.throttle(limiterAddress(req, this.trustProxy));
    return this.accounts.startOwnEnrolment(p.subject);
  }

  /** Confirms it with the first code. Returns ten recovery codes, once. Every sign-in of the account ends. */
  @Post('confirm')
  @HttpCode(200)
  async confirm(@Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<RecoveryCodes> {
    await this.signIn.throttle(limiterAddress(req, this.trustProxy));
    return this.accounts.confirmOwnEnrolment(p.subject, parse(mfaConfirmSchema, body).code, actorOf(p, req));
  }

  /** Makes ten new recovery codes (the old ones stop working). Needs the current password and a current code. Shown once. */
  @Post('recovery-codes')
  @HttpCode(200)
  async recoveryCodes(@Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<RecoveryCodes> {
    await this.signIn.throttle(limiterAddress(req, this.trustProxy));
    return this.accounts.regenerateRecoveryCodes(p.subject, parse(mfaDisableSchema, body), actorOf(p, req));
  }

  /** Turns it off: needs the current password and a current code (or a recovery code). Every sign-in of the account ends. */
  @Post('disable')
  @HttpCode(204)
  async disable(@Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<void> {
    await this.signIn.throttle(limiterAddress(req, this.trustProxy));
    await this.accounts.disableOwnMfa(p.subject, parse(mfaDisableSchema, body), actorOf(p, req));
  }
}
