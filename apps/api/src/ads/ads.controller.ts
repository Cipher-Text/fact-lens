import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post, Put, Req } from '@nestjs/common';
import { adCampaignInputSchema, adInputSchema, adPlacementInputSchema, advertiserInputSchema, type Principal } from '@fact-lens/contracts';
import type { FastifyRequest } from 'fastify';
import { CurrentPrincipal, RequireCapability } from '../auth/decorators';
import { actorOf, parse } from '../common/http';
import { AdsService } from './ads.service';

/** The advertising module's editor routes. Every route needs `ads.manage`; nothing here is public (ADR-070). */
@Controller('ads')
@RequireCapability('ads.manage')
export class AdsController {
  constructor(@Inject(AdsService) private readonly ads: AdsService) {}

  @Get('advertisers')
  listAdvertisers() {
    return this.ads.listAdvertisers();
  }

  @Post('advertisers')
  createAdvertiser(@Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.ads.createAdvertiser(parse(advertiserInputSchema, body), actorOf(p, req));
  }

  @Put('advertisers/:id')
  updateAdvertiser(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.ads.updateAdvertiser(id, parse(advertiserInputSchema, body), actorOf(p, req));
  }

  @Get('campaigns')
  listCampaigns() {
    return this.ads.listCampaigns();
  }

  @Post('campaigns')
  createCampaign(@Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.ads.createCampaign(parse(adCampaignInputSchema, body), actorOf(p, req));
  }

  @Put('campaigns/:id')
  updateCampaign(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.ads.updateCampaign(id, parse(adCampaignInputSchema, body), actorOf(p, req));
  }

  @Get('placements')
  listPlacements() {
    return this.ads.listPlacements();
  }

  /** Placements are seeded with their keys; an editor changes the name, description and formats, never the key. */
  @Put('placements/:id')
  updatePlacement(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.ads.updatePlacement(id, parse(adPlacementInputSchema, body), actorOf(p, req));
  }

  @Get('ads')
  listAds() {
    return this.ads.listAds();
  }

  @Post('ads')
  createAd(@Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.ads.createAd(parse(adInputSchema, body), actorOf(p, req));
  }

  @Put('ads/:id')
  updateAd(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.ads.updateAd(id, parse(adInputSchema, body), actorOf(p, req));
  }
}
