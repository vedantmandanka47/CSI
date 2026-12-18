import { Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';
import { AuthMailService } from '../../../../../apps/api/src/modules/auth/auth-mail.service.js';
import { env } from '../../../../../apps/api/src/config/env.js';

jest.mock('nodemailer', () => ({ createTransport: jest.fn() }));
jest.mock('../../../../../apps/api/src/config/env.js', () => ({
  env: {
    NODE_ENV: 'production',
    PUBLIC_APP_URL: 'https://example.test',
    MAIL_HOST: 'smtp.example.test',
    MAIL_PORT: 587,
    MAIL_FROM: 'no-reply@example.test',
  },
}));

describe('AuthMailService', () => {
  const sendMail = jest.fn();
  beforeEach(() => {
    jest.clearAllMocks();
    (createTransport as jest.Mock).mockReturnValue({ sendMail });
  });

  it.each(['verify-email', 'reset-password'] as const)(
    'sends %s links with TLS and a fragment',
    async (route) => {
      await new AuthMailService().send('member@example.test', route, 'fixture');
      expect(createTransport).toHaveBeenCalledWith(expect.objectContaining({ requireTLS: true }));
      const message = sendMail.mock.calls[0][0];
      expect(message.to).toBe('member@example.test');
      expect(message.text).toContain('https://example.test/' + route + '#token=fixture');
    },
  );

  it('rejects insecure public origins in production', () => {
    const origin = env.PUBLIC_APP_URL;
    try {
      env.PUBLIC_APP_URL = 'http://example.test';
      expect(() => new AuthMailService()).toThrow('HTTPS');
    } finally {
      env.PUBLIC_APP_URL = origin;
    }
  });

  it('logs only the operation on a delivery failure', async () => {
    const log = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
    try {
      sendMail.mockRejectedValueOnce(new Error('sensitive SMTP details'));
      await new AuthMailService().send('member@example.test', 'reset-password', 'fixture');
      expect(log.mock.calls).toEqual([['Email delivery failed for reset-password']]);
    } finally {
      log.mockRestore();
    }
  });
});
