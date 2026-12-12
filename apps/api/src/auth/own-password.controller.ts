import { Body, Controller, HttpCode, Inject, Optional, Put, Req } from '@nestjs/common';
import { passwordChangeSchema, type Principal } from '@fact-lens/contracts';
import type { FastifyRequest } from 'fastify';
import { actorOf, parse } from '../common/http';
import { limiterAddress, TRUST_PROXY } from '../common/reader-address';
import { AccountsService } from './accounts.service';
import { CurrentPrincipal } from './decorators';
import { SignInService } from './sign-in.service';

/**
 * Changes the signed-in person's own password. It needs the current password, is rate limited per address like the
 * sign-in (a stolen access token must not be a way to guess the password), and ends every sign-in of the account.
 */
@Controller('me')
export class OwnPasswordController {
  constructor(
    @Inject(AccountsService) private readonly accounts: AccountsService,
    @Inject(SignInService) private readonly signIn: SignInService,
    @Optional() @Inject(TRUST_PROXY) private readonly trustProxy: boolean = false,
  ) {}

  @Put('password')
  @HttpCode(204)
  async changePassword(@Body() body: unknown, @CurrentPrincipal() principal: Principal, @Req() req: FastifyRequest): Promise<void> {
    await this.signIn.throttle(limiterAddress(req, this.trustProxy));
    await this.accounts.changeOwnPassword(principal.subject, parse(passwordChangeSchema, body), actorOf(principal, req));
  }
}
