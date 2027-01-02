import { Body, Controller, Get, Inject, Param, ParseUUIDPipe, Post, Put, Query, Req } from '@nestjs/common';
import {
  correctionCreateSchema, editorialCapabilities, leadImageSchema, newsRelatedSchema, localeCodeSchema, revisionCreateSchema, newsCreateSchema,
  newsFilterSchema, newsListQuerySchema, newsMetaSchema, rescheduleRequestSchema, scheduleQuerySchema, transitionRequestSchema, translationSaveSchema,
  type Principal, type NewsCounts, type NewsDetail, type NewsList, type ScheduleList,
} from '@fact-lens/contracts';
import type { FastifyRequest } from 'fastify';
import { actorOf as actor, parse } from '../common/http';
import { CurrentPrincipal, RequireAnyCapability, RequireCapability } from '../auth/decorators';
import { NewsService } from './news.service';

@Controller('news')
export class NewsController {
  constructor(@Inject(NewsService) private readonly news: NewsService) {}

  @Get()
  @RequireAnyCapability(...editorialCapabilities)
  list(@Query() query: unknown, @CurrentPrincipal() p: Principal): Promise<NewsList> {
    return this.news.list(parse(newsListQuerySchema, query), p.subject);
  }

  // Declared before `:id` so "counts" is never read as an id.
  @Get('counts')
  @RequireAnyCapability(...editorialCapabilities)
  counts(@Query() query: unknown, @CurrentPrincipal() p: Principal): Promise<NewsCounts> {
    return this.news.counts(parse(newsFilterSchema, query), p.subject);
  }

  /** The publishing calendar. Declared before `:id` for the same reason as "counts". */
  @Get('schedules')
  @RequireAnyCapability(...editorialCapabilities)
  schedules(@Query() query: unknown, @CurrentPrincipal() p: Principal): Promise<ScheduleList> {
    return this.news.schedules(p, parse(scheduleQuerySchema, query).newsId);
  }

  @Get(':id')
  @RequireAnyCapability(...editorialCapabilities)
  detail(@Param('id', ParseUUIDPipe) id: string, @CurrentPrincipal() p: Principal): Promise<NewsDetail> {
    return this.news.detail(id, p);
  }

  @Get(':id/revisions')
  @RequireAnyCapability(...editorialCapabilities)
  revisions(@Param('id', ParseUUIDPipe) id: string) {
    return this.news.revisions(id);
  }

  @Get(':id/timeline')
  @RequireAnyCapability(...editorialCapabilities)
  timeline(@Param('id', ParseUUIDPipe) id: string) {
    return this.news.timeline(id);
  }

  @Post()
  @RequireCapability('news.edit')
  create(@Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.news.create(parse(newsCreateSchema, body), actor(p, req));
  }

  /** Sets or removes the lead image of the open revision. The lists and Most read show it once it is cleared for the web. */
  /** The Read next picks of a news item (docs/23 section 5). Anyone editorial may read them. */
  @Get(':id/related')
  @RequireAnyCapability(...editorialCapabilities)
  related(@Param('id', ParseUUIDPipe) id: string) {
    return this.news.relatedOf(id);
  }

  /** Replaces the Read next picks: up to three live news items, in order. Audited. */
  @Put(':id/related')
  @RequireCapability('news.edit')
  setRelated(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.news.setRelated(id, parse(newsRelatedSchema, body).related, actor(p, req));
  }

  @Put(':id/lead-image')
  @RequireCapability('news.edit')
  leadImage(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.news.setLeadImage(id, parse(leadImageSchema, body).mediaAssetId, actor(p, req));
  }

  @Put(':id/meta')
  @RequireCapability('news.edit')
  meta(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.news.updateMeta(id, parse(newsMetaSchema, body), actor(p, req));
  }

  @Put(':id/translations/:locale')
  @RequireCapability('news.edit')
  saveTranslation(
    @Param('id', ParseUUIDPipe) id: string, @Param('locale') locale: string, @Body() body: unknown,
    @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest,
  ) {
    return this.news.saveTranslation(id, parse(localeCodeSchema, locale), parse(translationSaveSchema, body), actor(p, req));
  }

  @Post(':id/revisions')
  @RequireCapability('news.edit')
  createRevision(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.news.createRevision(id, parse(revisionCreateSchema, body), actor(p, req));
  }

  /** The capability is checked in the service: it depends on the move and the desk's policy. */
  @Post(':id/transitions')
  @RequireAnyCapability(...editorialCapabilities)
  transition(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.news.transition(id, parse(transitionRequestSchema, body), actor(p, req));
  }

  /** Moves a waiting schedule. The capability is checked in the service: it depends on the desk's policy. */
  @Put(':id/schedule')
  @RequireAnyCapability(...editorialCapabilities)
  reschedule(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.news.reschedule(id, parse(rescheduleRequestSchema, body), actor(p, req));
  }

  @Post(':id/corrections')
  @RequireCapability('news.correct')
  correct(@Param('id', ParseUUIDPipe) id: string, @Body() body: unknown, @CurrentPrincipal() p: Principal, @Req() req: FastifyRequest) {
    return this.news.createCorrection(id, parse(correctionCreateSchema, body), actor(p, req));
  }
}
