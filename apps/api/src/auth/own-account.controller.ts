import { Body, Controller, Delete, Get, HttpCode, Inject, Param, ParseUUIDPipe, Post, Put, Req } from '@nestjs/common';
import { profileUpdateSchema, type AccountActivity, type OwnSession, type Principal, type Profile } from '@fact-lens/contracts';
import type { FastifyRequest } from 'fastify';
import { parse } from '../common/http';
import { CurrentPrincipal } from './decorators';
import { OwnAccountService } from './own-account.service';

/**
 * The signed-in person's own account: profile, name, sign-ins and activity. Every route acts on `principal.subject`
 * only, so there is no id to guess, and none of it needs a capability: anyone with an account may manage their own.
 */
@Controller('me')
export class OwnAccountController {
  constructor(@Inject(OwnAccountService) private readonly own: OwnAccountService) {}

  @Get('profile')
  profile(@CurrentPrincipal() p: Principal): Promise<Profile> {
    return this.own.profile(p.subject, p.roles, p.capabilities);
  }

  @Put('profile')
  updateProfile(@Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<{ displayName: string }> {
    return this.own.updateProfile(p.subject, parse(profileUpdateSchema, body), String(req.id));
  }

  @Get('sessions')
  sessions(@CurrentPrincipal() p: Principal): Promise<OwnSession[]> {
    return this.own.sessions(p.subject, p.sessionId ?? null);
  }

  // Declared before `sessions/:id` so "others" is never read as an id.
  @Post('sessions/revoke-others')
  async revokeOthers(@CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<{ revoked: number }> {
    return { revoked: await this.own.revokeOtherSessions(p.subject, p.sessionId ?? null, String(req.id)) };
  }

  @Delete('sessions/:id')
  @HttpCode(204)
  async revoke(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest): Promise<void> {
    await this.own.revokeSession(p.subject, id, p.sessionId ?? null, String(req.id));
  }

  @Get('activity')
  activity(@CurrentPrincipal() p: Principal): Promise<AccountActivity[]> {
    return this.own.activity(p.subject);
  }
}
