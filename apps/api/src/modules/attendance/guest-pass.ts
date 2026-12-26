import { currentPolicy } from '../../common/utils/account-access.js';
import {
  BadRequestException,
  Body,
  Controller,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Request } from 'express';
import { GuestRegisterSchema } from '@csi/shared';
import { NoStore, Public } from '../../common/decorators/index.js';
import { generateSecureToken, hashToken } from '../../common/crypto/tokens.js';
import { RateLimiterService } from '../../common/services/rate-limiter.service.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { EmailService } from '../../infra/email/email.service.js';
import { env } from '../../config/env.js';

@NoStore()
@Controller('events')
export class GuestPassController {
  constructor(
    private db: PrismaService,
    private mail: EmailService,
    private limits: RateLimiterService,
  ) {}
  @Public()
  @Post(':id/guest-pass')
  async issue(
    @Param('id', ParseUUIDPipe) eventId: string,
    @Body() raw: unknown,
    @Req() req: Request,
  ) {
    const parsed = GuestRegisterSchema.safeParse(raw);
    if (!parsed.success) throw new BadRequestException('Enter guest details and confirm consent.');
    const { name, email, college, phone } = parsed.data;
    await this.limits.assertLimit('guest-pass:' + req.ip, env.CAMPUS_GUEST_IP_LIMIT, 60000);
    await this.limits.assertLimit('guest-address:' + hashToken(email), 4, 3600000);
    const event = await this.db.event.findUnique({ where: { id: eventId } });
    const now = new Date();
    if (
      !event?.planId ||
      !['published', 'registration_open', 'live'].includes(event.state) ||
      event.endsAt <= now
    )
      throw new BadRequestException('Guest passes are unavailable.');
    const response = {
      message:
        'Check your email for the temporary pass. CSI account holders should use their member ID.',
    };
    if ((await currentPolicy(this.db)).attendance?.guestPasses === false)
      throw new BadRequestException('Guest passes are disabled.');
    if (await this.db.user.findUnique({ where: { email }, select: { id: true } })) return response;
    const token = 'csi_guest.' + generateSecureToken();
    const pass = {
      passHash: hashToken(token),
      passIssued: now,
      passExpires: new Date(+event.endsAt + 1800000),
    };
    const existing = await this.db.eventGuest.findUnique({
      where: { event_guest_unique: { eventId, email } },
    });
    if (existing && existing.status !== 'pass') return response;
    await this.db.eventGuest.upsert({
      where: { event_guest_unique: { eventId, email } },
      create: { eventId, email, name, phone, college, consentAt: now, status: 'pass', ...pass },
      update: pass,
    });
    const link = new URL('/events/' + encodeURIComponent(event.slug), env.PUBLIC_APP_URL);
    link.hash = 'guest-pass=' + token;
    const text =
      'Open your guest attendance QR for ' +
      event.title +
      '. This does not register you for the event. Keep this link private. ' +
      link.href;
    if (
      !(await this.mail.sendMail({
        to: email,
        subject: 'CSI GCET guest attendance pass',
        text,
        html:
          '<p>Show the attendance QR at the event. This pass does not register you.</p><a href="' +
          link.href +
          '">Open guest pass</a>',
      }))
    )
      throw new ServiceUnavailableException('Pass email failed. Please try again.');
    return response;
  }
}
