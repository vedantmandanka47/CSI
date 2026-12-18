import { Injectable, Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { env } from '../../config/env.js';

@Injectable()
export class AuthMailService {
  private readonly logger = new Logger(AuthMailService.name);
  private readonly transport = createTransport({
    host: env.MAIL_HOST,
    port: env.MAIL_PORT,
    secure: env.MAIL_PORT === 465,
    requireTLS: env.NODE_ENV === 'production',
    auth:
      env.MAIL_USER && !(env.MAIL_USER === 'dev' && env.MAIL_PASS === 'dev')
        ? { user: env.MAIL_USER, pass: env.MAIL_PASS }
        : undefined,
    connectionTimeout: 10000,
    socketTimeout: 15000,
  });

  constructor() {
    if (env.NODE_ENV === 'production' && new URL(env.PUBLIC_APP_URL).protocol !== 'https:') {
      throw new Error('Authentication links require an HTTPS PUBLIC_APP_URL in production');
    }
  }

  async send(to: string, route: 'verify-email' | 'reset-password', token: string) {
    const verify = route === 'verify-email';
    const link = new URL('/' + route, env.PUBLIC_APP_URL);
    // Fragments stay in the browser, out of server access logs.
    link.hash = new URLSearchParams({ token }).toString();
    const subject = verify ? 'Verify your CSI GCET email' : 'Reset your CSI GCET password';
    try {
      await this.transport.sendMail({
        from: env.MAIL_FROM,
        to,
        subject,
        text: [
          subject,
          link.href,
          'This single-use link expires in ' + (verify ? '24 hours.' : 'one hour.'),
          'If you did not request this, you can ignore this email.',
        ].join('\n\n'),
      });
    } catch {
      // SMTP errors may contain recipient addresses or message contents.
      this.logger.error('Email delivery failed for ' + route);
    }
  }
}
