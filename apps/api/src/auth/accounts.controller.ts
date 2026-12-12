import { Body, Controller, Get, HttpCode, Inject, Optional, Param, ParseUUIDPipe, Post, Put, Req, Res } from '@nestjs/common';
import {
  accountRolesSchema, accountStatusChangeSchema, adminPasswordSetSchema, mfaPolicyBodySchema, enrolmentConfirmSchema, invitationAcceptSchema, invitationCreateSchema,
  type Account, type Invitation, type MfaPolicyBody, type RoleOption, type InvitationAccepted, type Principal, type RecoveryCodes,
} from '@fact-lens/contracts';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { parse } from '../common/http';
import { actorOf } from '../common/http';
import { limiterAddress, TRUST_PROXY } from '../common/reader-address';
import { CurrentPrincipal, Public, RequireCapability } from './decorators';
import { AccountsService } from './accounts.service';
import { SignInService } from './sign-in.service';

/** Account administration for the people who run the newsroom. Needs user.manage, which is privileged (MFA required). */
@Controller('accounts')
@RequireCapability('user.manage')
export class AccountsController {
  constructor(@Inject(AccountsService) private readonly accounts: AccountsService) {}

  @Get()
  list(): Promise<Account[]> {
    return this.accounts.list();
  }

  /** The roles that can be given to an account. */
  @Get('roles')
  roles(): Promise<RoleOption[]> {
    return this.accounts.roleOptions();
  }

  /** Whether the authenticator app is required for everyone or each person chooses. */
  @Get('policy')
  policy(): Promise<MfaPolicyBody> {
    return this.accounts.currentPolicy().then((policy) => ({ policy }));
  }

  /** Changes that policy. Audited. Moving to `required` is refused while an active account has no authenticator yet. */
  @Put('policy')
  async setPolicy(@Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<MfaPolicyBody> {
    return { policy: await this.accounts.changePolicy(parse(mfaPolicyBodySchema, body).policy, actorOf(p, req)) };
  }

  /** Invites a new person. The one-time link is returned here, once, for the administrator to pass on. */
  @Post('invitations')
  invite(@Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<Invitation> {
    return this.accounts.invite(parse(invitationCreateSchema, body), actorOf(p, req));
  }

  /** A new link for an account that forgot its password or lost its authenticator app. */
  @Post(':id/invitation')
  reissue(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<Invitation> {
    return this.accounts.reissue(id, actorOf(p, req));
  }

  /** Sets a new password for another account (for someone who cannot use a link). Ends its sign-ins and lifts a lock. */
  @Put(':id/password')
  password(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<Account> {
    return this.accounts.setPassword(id, parse(adminPasswordSetSchema, body), actorOf(p, req));
  }

  /** Removes another account's authenticator (a lost phone) where people may choose. */
  @Post(':id/mfa/reset')
  @HttpCode(200)
  resetMfa(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<Account> {
    return this.accounts.resetMfa(id, actorOf(p, req));
  }

  @Put(':id/roles')
  setRoles(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<Account> {
    return this.accounts.setRoles(id, parse(accountRolesSchema, body), actorOf(p, req));
  }

  @Put(':id/status')
  status(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<Account> {
    return this.accounts.setStatus(id, parse(accountStatusChangeSchema, body), actorOf(p, req));
  }
}

/**
 * The public steps of an invitation: accepting it (a password, then the authenticator setup) and confirming the setup.
 * Both are rate limited per address, because the confirmation step takes a six-digit code.
 */
@Public()
@Controller('auth/invitations')
export class InvitationsController {
  constructor(
    @Inject(AccountsService) private readonly accounts: AccountsService,
    @Inject(SignInService) private readonly signIn: SignInService,
    @Optional() @Inject(TRUST_PROXY) private readonly trustProxy: boolean = false,
  ) {}

  @Post('accept')
  @HttpCode(200)
  async accept(@Body() body: unknown, @Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply): Promise<InvitationAccepted> {
    await this.signIn.throttle(limiterAddress(req, this.trustProxy));
    const input = parse(invitationAcceptSchema, body);
    void reply.header('cache-control', 'no-store');
    return this.accounts.accept(input.token, input.password);
  }

  @Post('confirm')
  @HttpCode(200)
  async confirm(@Body() body: unknown, @Req() req: FastifyRequest, @Res({ passthrough: true }) reply: FastifyReply): Promise<RecoveryCodes> {
    await this.signIn.throttle(limiterAddress(req, this.trustProxy));
    const input = parse(enrolmentConfirmSchema, body);
    void reply.header('cache-control', 'no-store');
    return this.accounts.confirmEnrolment(input.enrolmentToken, input.code);
  }
}
