import { Controller, Get, Inject, NotFoundException, Optional, Param, Query, Req, Res } from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { localeCodeSchema, type AdSelection } from '@fact-lens/contracts';
import { z } from 'zod';
import { Public } from '../auth/decorators';
import { limiterAddress, TRUST_PROXY } from '../common/reader-address';
import { parse } from '../common/http';
import { AdsPublicService } from './ads-public.service';

/** What the site tells the API about the reader. Every field is optional; a missing one matches only ads that do not target it. */
const selectionQuerySchema = z.object({
  locale: localeCodeSchema.optional(),
  device: z.enum(['desktop', 'mobile']).optional(),
  /** A section's id or its key (the site knows the key). */
  category: z.string().trim().min(1).max(100).optional(),
});

/** The reader's side of advertising (ADR-070). Public: the page asks, and a click follows a signed link. */
@Controller()
export class AdsPublicController {
  constructor(
    @Inject(AdsPublicService) private readonly ads: AdsPublicService,
    @Optional() @Inject(TRUST_PROXY) private readonly trustProxy: boolean = false,
  ) {}

  @Public()
  @Get('public/ads/:placementKey')
  select(@Param('placementKey') placementKey: string, @Query() query: unknown): Promise<AdSelection> {
    const q = parse(selectionQuerySchema, query);
    return this.ads.select(placementKey, {
      device: q.device ?? null,
      locale: q.locale ?? null,
      categoryId: q.category ?? null,
    });
  }

  /** A click. A refused link answers 404, the same as a missing page, so a guessed link tells nothing. */
  @Public()
  @Get('ads/go')
  async go(@Query('t') token: string | undefined, @Req() req: FastifyRequest, @Res() reply: FastifyReply): Promise<void> {
    const address = limiterAddress(req, this.trustProxy) ?? 'unknown';
    const target = token ? await this.ads.target(token, address) : null;
    if (!target) throw new NotFoundException('Not found');
    reply.header('cache-control', 'no-store');
    reply.code(302).header('location', target).send();
  }
}
