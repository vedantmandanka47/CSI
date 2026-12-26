import { env } from '../../config/env.js';
import { hashToken } from '../../common/crypto/tokens.js';
import {
  Controller,
  Get,
  Post,
  Put,
  GoneException,
  Param,
  ParseUUIDPipe,
  Query,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { EventsService } from './events.service.js';
import { VenuesService } from '../venues/venues.service.js';
import {
  EventListQuerySchema,
  GuestRegisterSchema,

  CheckConflictSchema,
  PermissionCode,
  CurrentUser,
  PublicEventDetail,
  RegistrationResponse,
} from '@csi/shared';
import { Public, Authenticated, RequirePermission, ReqUser, ExemptCsrf } from '../../common/decorators/index.js';
import { RateLimiterService } from '../../common/services/rate-limiter.service.js';
import { buildContentDispositionHeader } from '../../common/utils/content-disposition.util.js';

@Controller('events')
export class EventsController {
  constructor(
    private readonly eventsService: EventsService,
    private readonly venuesService: VenuesService,
    private readonly rateLimiter: RateLimiterService,
  ) {}

  /**
   * Public event discovery with filters and pagination
   */
  @Public()
  @Get()
  async getEvents(@Query() rawQuery: Record<string, unknown>) {
    const parseResult = EventListQuerySchema.safeParse(rawQuery);
    if (!parseResult.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid event list query parameters',
        fields: parseResult.error.flatten().fieldErrors,
      });
    }

    return this.eventsService.findPublicEvents(parseResult.data);
  }

  /**
   * Public calendar subscription feed (RFC 5545)
   */
  @Public()
  @Get('calendar.ics')
  async getCalendarFeed(
    @Query('category') category: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    await this.rateLimiter.assertLimit(`cal-feed:${ip}`, 60, 60 * 60 * 1000); // 60/hr

    const icsContent = await this.eventsService.generateCalendarFeed(category);

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      buildContentDispositionHeader('csi-gcet-events.ics', 'inline'),
    );
    res.setHeader('Cache-Control', 'no-store');
    return res.send(icsContent);
  }

  /**
   * Single event RFC 5545 download
   */
  @Public()
  @Get(':id/ics')
  async getSingleEventIcs(
    @Param('id', ParseUUIDPipe) id: string,
    @Res() res: Response,
  ) {
    const { ics, slug } = await this.eventsService.generateEventIcs(id);

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      buildContentDispositionHeader(`${slug}.ics`, 'attachment'),
    );
    res.setHeader('Cache-Control', 'no-store');
    return res.send(ics);
  }

  /**
   * Public event details by slug or UUID
   */
  @Public()
  @Get(':slug')
  async getEventBySlug(
    @Param('slug') slug: string,
    @ReqUser() currentUser: CurrentUser | null,
  ): Promise<{ data: PublicEventDetail }> {
    const data = await this.eventsService.findPublicEventBySlug(slug, currentUser?.id);
    return { data };
  }

  /**
   * Authenticated member event registration
   */
  @Authenticated()
  @RequirePermission(PermissionCode.EVENT_REGISTER)
  @Post(':id/register')
  @HttpCode(HttpStatus.OK)
  async registerMember(
    @Param('id', ParseUUIDPipe) eventId: string,
    @ReqUser() currentUser: CurrentUser,
    @Body() body: { notes?: string },
  ): Promise<{ data: RegistrationResponse }> {
    await this.rateLimiter.assertLimit(`register-user:${currentUser.id}`, 20, 60 * 1000); // 20/min
    const data = await this.eventsService.registerMember(eventId, currentUser.id, body?.notes);
    return { data };
  }

  /**
   * Public guest event registration with DPDP consent
   */
  @Public()
  @ExemptCsrf()
  @Post(':id/guests')
  @HttpCode(HttpStatus.OK)
  async registerGuest(
    @Param('id', ParseUUIDPipe) eventId: string,
    @Body() rawBody: unknown,
    @Req() req: Request,
  ): Promise<{ data: RegistrationResponse }> {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    await this.rateLimiter.assertLimit(`register-guest:${ip}`, env.CAMPUS_GUEST_IP_LIMIT, 60000);

    const parseResult = GuestRegisterSchema.safeParse(rawBody);
    if (!parseResult.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid guest registration data',
        fields: parseResult.error.flatten().fieldErrors,
      });
    }

    await this.rateLimiter.assertLimit('guest:email:' + hashToken(parseResult.data.email), 10, 60000);
    const data = await this.eventsService.registerGuest(eventId, parseResult.data, ip);
    return { data };
  }

  /**
   * Cancel event registration
   */
  @Authenticated()
  @RequirePermission(PermissionCode.EVENT_REGISTER)
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelRegistration(
    @Param('id', ParseUUIDPipe) eventId: string,
    @ReqUser() currentUser: CurrentUser,
  ): Promise<{ message: string; promoted_waitlist_id?: string }> {
    return this.eventsService.cancelRegistration(eventId, currentUser.id);
  }

  /**
   * Check venue availability and identify potential double-booking conflicts
   */
  @Post('check-conflicts')
  @RequirePermission(PermissionCode.VENUE_BOOK)
  @HttpCode(HttpStatus.OK)
  async checkConflicts(@Body() rawBody: unknown) {
    const parseResult = CheckConflictSchema.safeParse(rawBody);
    if (!parseResult.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid conflict check parameters.',
        fields: parseResult.error.flatten().fieldErrors,
      });
    }

    const data = await this.venuesService.checkConflict(
      parseResult.data.venue_id,
      new Date(parseResult.data.starts_at),
      new Date(parseResult.data.ends_at),
      parseResult.data.exclude_event_id,
    );
    return { data };
  }

  // Keep explicit failures for old clients so they cannot bypass venue or review gates.
  @Post()
  @RequirePermission(PermissionCode.EVENT_CREATE)
  createEvent() {
    throw new GoneException('Use Event planning to propose and reserve an event.');
  }

  @Put(':id')
  @RequirePermission(PermissionCode.EVENT_EDIT)
  updateEvent() {
    throw new GoneException('Use Event planning to change an occurrence.');
  }
}
