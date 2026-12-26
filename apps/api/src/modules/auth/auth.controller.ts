import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import {
  Controller,
  SetMetadata,
  Param,
  ParseUUIDPipe,
  Post,
  Get,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import {
  PermissionCode,
  SignupPayloadSchema,
  LoginPayloadSchema,
  ForgotPasswordPayloadSchema,
  ResetPasswordPayloadSchema,
  VerifyEmailPayloadSchema,
  CurrentUser,
} from '@csi/shared';
import {
  RequirePermission,
  Public,
  Authenticated,
  ReqUser,
  ExemptCsrf,
  NoStore,
} from '../../common/decorators/index.js';
import { RateLimiterService } from '../../common/services/rate-limiter.service.js';
import { getCsrfCookieName, signCsrfToken, hashToken } from '../../common/crypto/tokens.js';
import { env } from '../../config/env.js';

@SetMetadata('accountAccess', true)
@NoStore()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly rateLimiter: RateLimiterService,
  ) {}

  @Post('president-create')
  @RequirePermission(PermissionCode.ROSTER_MANAGE)
  createAccount(@ReqUser() actor: CurrentUser, @Body() body: unknown, @Req() req: Request) {
    if (!actor.roles.includes('president')) throw new ForbiddenException();
    const { reason, branch, year, ...fields } = SignupPayloadSchema.extend({
      branch: z.string().trim().max(50).nullish(),
      year: z.number().int().min(1).max(4).nullish(),
      full_name: z.string().trim().min(2).max(100),
      phone: z.string().trim().max(20).nullable().optional(),
      enrollment_no: z
        .string()
        .trim()
        .regex(/^[a-zA-Z0-9]{6,20}$/),
      reason: z.string().trim().min(3).max(255),
    })
      .strict()
      .parse(body);
    return this.authService.signup(fields, req.ip, {
      actor: actor.id,
      reason,
      branch,
      year,
      presidentOnly: true,
    });
  }

  @Post('invite')
  @RequirePermission(PermissionCode.ROSTER_MANAGE)
  invite(@ReqUser() actor: CurrentUser, @Body() body: unknown, @Req() req: Request) {
    const { reason, ...fields } = SignupPayloadSchema.omit({ password: true, phone: true })
      .extend({
        reason: z.string().trim().min(3).max(500),
        enrollment_no: z
          .string()
          .trim()
          .regex(/^[a-zA-Z0-9]{6,20}$/),
      })
      .parse(body);
    return this.authService.signup(
      { ...fields, password: randomBytes(32).toString('hex') + 'Aa1!' },
      req.ip,
      { actor: actor.id, reason },
    );
  }

  /**
   * Issue CSRF token for client handshake
   */
  @Public()
  @Get('csrf')
  getCsrfToken(@Res({ passthrough: true }) res: Response): { csrfToken: string } {
    const csrfToken = signCsrfToken(env.CSRF_SECRET);
    const isProduction = env.NODE_ENV === 'production';

    res.cookie(getCsrfCookieName(isProduction), csrfToken, {
      httpOnly: false,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: 24 * 60 * 60 * 1000,
    });

    return { csrfToken };
  }

  /**
   * User Signup / Registration
   */
  @Public()
  @ExemptCsrf()
  @Post('signup')
  async signup(@Body() rawBody: unknown, @Req() req: Request) {
    const result = SignupPayloadSchema.safeParse(rawBody);
    if (!result.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid signup payload',
        fields: result.error.flatten().fieldErrors,
      });
    }

    const ip = req.ip || 'unknown-ip';
    await this.rateLimiter.assertLimit(`signup:${ip}`, env.CAMPUS_AUTH_IP_LIMIT, 15 * 60 * 1000);
    await this.rateLimiter.assertLimit(
      'signup:email:' + hashToken(result.data.email.trim().toLowerCase()),
      5,
      900000,
    );

    return this.authService.signup(result.data, ip);
  }

  /**
   * Email Verification
   */
  @Public()
  @ExemptCsrf()
  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  async verifyEmail(@Body() rawBody: unknown, @Req() req: Request) {
    const result = VerifyEmailPayloadSchema.safeParse(rawBody);
    if (!result.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid verification token payload',
        fields: result.error.flatten().fieldErrors,
      });
    }

    const ip = req.ip || 'unknown-ip';
    await this.rateLimiter.assertLimit(`verify-email:${ip}`, env.CAMPUS_AUTH_IP_LIMIT, 900000);
    await this.rateLimiter.assertLimit('verify:token:' + hashToken(result.data.token), 10, 900000);
    return this.authService.verifyEmail(result.data.token, ip);
  }

  /**
   * User Credentials Login (Argon2id + Session Cookie)
   */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() rawBody: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = LoginPayloadSchema.safeParse(rawBody);
    if (!result.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid login payload',
        fields: result.error.flatten().fieldErrors,
      });
    }

    const ip = req.ip || 'unknown-ip';
    const normalizedEmail = result.data.email.trim().toLowerCase();
    await this.rateLimiter.assertLimit(
      `login:email:${hashToken(normalizedEmail)}`,
      5,
      15 * 60 * 1000,
    );
    await this.rateLimiter.assertLimit(`login:ip:${ip}`, env.CAMPUS_AUTH_IP_LIMIT, 15 * 60 * 1000);

    const userAgent = req.headers['user-agent'];
    const authResult = await this.authService.login(result.data, ip, userAgent);

    // Reset only the per-email counter on successful credentials; do not reset IP counter on single success
    await this.rateLimiter.reset(`login:email:${hashToken(normalizedEmail)}`);

    const isProduction = env.NODE_ENV === 'production';

    // Set HttpOnly session cookie
    res.cookie('csi_session', authResult.sessionToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      expires: authResult.expiresAt,
    });

    // Refresh HMAC-signed CSRF cookie alongside session
    const csrfToken = signCsrfToken(env.CSRF_SECRET);
    res.cookie(getCsrfCookieName(isProduction), csrfToken, {
      httpOnly: false,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      message: 'Login successful',
      user: authResult.user,
    };
  }

  /**
   * Current Authenticated User Identity
   */
  @Authenticated()
  @Get('me')
  async me(@ReqUser() user: CurrentUser): Promise<CurrentUser> {
    return this.authService.me(user.id);
  }

  /**
   * Logout and Invalidate Active Session
   */
  @Authenticated()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() req: Request,
    @ReqUser() user: CurrentUser,
    @Res({ passthrough: true }) res: Response,
  ) {
    const sessionId = (req as unknown as { sessionId?: string }).sessionId;
    const ip = req.ip || 'unknown-ip';

    await this.authService.logout(sessionId, user.id, ip);

    // Clear session and CSRF cookies
    const isProduction = env.NODE_ENV === 'production';
    res.clearCookie('csi_session', { path: '/' });
    res.clearCookie(getCsrfCookieName(isProduction), { path: '/', secure: isProduction });

    return { message: 'Successfully logged out' };
  }

  @Public()
  @ExemptCsrf()
  @Post('resend-verification')
  @HttpCode(HttpStatus.OK)
  async resendVerification(@Body() rawBody: unknown, @Req() req: Request) {
    const result = ForgotPasswordPayloadSchema.safeParse(rawBody);
    if (!result.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Enter a valid email address',
      });
    }
    await this.rateLimiter.assertLimit(
      `resend-ip:${req.ip}`,
      env.CAMPUS_AUTH_IP_LIMIT,
      60 * 60 * 1000,
    );
    await this.rateLimiter.assertLimit(
      `resend:${hashToken(result.data.email.trim().toLowerCase())}`,
      3,
      60 * 60 * 1000,
    );
    return this.authService.resendVerification(result.data.email.trim().toLowerCase());
  }

  /**
   * Forgot Password Request
   */
  @Public()
  @ExemptCsrf()
  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(@Body() rawBody: unknown, @Req() req: Request) {
    const result = ForgotPasswordPayloadSchema.safeParse(rawBody);
    if (!result.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid forgot password payload',
        fields: result.error.flatten().fieldErrors,
      });
    }

    const ip = req.ip || 'unknown-ip';
    const normalizedEmail = result.data.email.trim().toLowerCase();
    await this.rateLimiter.assertLimit(`forgot:${hashToken(normalizedEmail)}`, 3, 60 * 60 * 1000);
    await this.rateLimiter.assertLimit(`forgot:ip:${ip}`, env.CAMPUS_AUTH_IP_LIMIT, 60 * 60 * 1000);

    return this.authService.forgotPassword(result.data.email, ip, result.data.use_backup);
  }

  @Public()
  @Post('mfa/setup')
  async setup(@Body('token') token: unknown, @Req() req: Request) {
    await this.rateLimiter.assertLimit('setup:' + req.ip, env.CAMPUS_AUTH_IP_LIMIT, 900000);
    if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token))
      throw new BadRequestException('Enter the full setup code.');
    await this.rateLimiter.assertLimit('setup:token:' + hashToken(token), 10, 900000);
    return this.authService.setupFactor(token);
  }

  @Authenticated()
  @Get('account')
  account(@ReqUser() user: CurrentUser, @Req() req: Request & { sessionId: string }) {
    return this.authService.account(user.id, req.sessionId);
  }

  @Authenticated()
  @Post('sessions/:id/revoke')
  revoke(@ReqUser() user: CurrentUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.authService.revoke(user.id, id);
  }

  @Authenticated()
  @Post('backup')
  async backup(@ReqUser() user: CurrentUser, @Body() body: unknown) {
    const parsed = LoginPayloadSchema.safeParse(body);
    if (!parsed.success || parsed.data.password.length > 128)
      throw new BadRequestException('Enter a valid email and your current password.');
    await this.rateLimiter.assertLimit('backup:' + user.id, 5, 900000);
    return this.authService.requestBackup(user, parsed.data.email, parsed.data.password);
  }

  @Authenticated()
  @Post('backup/verify')
  async confirmBackup(@ReqUser() user: CurrentUser, @Body('code') code: unknown) {
    await this.rateLimiter.assertLimit('backup-confirm:' + user.id, 5, 900000);
    if (typeof code !== 'string' || !/^\d{6}$/.test(code))
      throw new BadRequestException('Enter the six-digit code.');
    return this.authService.confirmBackup(user.id, code);
  }

  /**
   * Reset Password with Token
   */
  @Public()
  @ExemptCsrf()
  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  async resetPassword(@Body() rawBody: unknown, @Req() req: Request) {
    const result = ResetPasswordPayloadSchema.safeParse(rawBody);
    if (!result.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Invalid reset password payload',
        fields: result.error.flatten().fieldErrors,
      });
    }

    const ip = req.ip || 'unknown-ip';
    await this.rateLimiter.assertLimit(`reset-password:${ip}`, env.CAMPUS_AUTH_IP_LIMIT, 900000);
    await this.rateLimiter.assertLimit('reset:token:' + hashToken(result.data.token), 5, 900000);
    return this.authService.resetPassword(result.data.token, result.data.new_password, ip);
  }
}
