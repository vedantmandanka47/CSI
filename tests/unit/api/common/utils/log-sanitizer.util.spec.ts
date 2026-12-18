import {
  sanitizeLogQuery,
  sanitizeLogUrl,
} from '../../../../../apps/api/src/common/utils/log-sanitizer.util.js';

describe('Log Sanitizer Utility (TASK-050 / F36)', () => {
  it('strips entire query string on sensitive auth and verification routes', () => {
    expect(sanitizeLogUrl('/api/auth/reset-password?token=secret123&foo=bar')).toBe(
      '/api/auth/reset-password?[REDACTED]',
    );
    expect(sanitizeLogUrl('/api/auth/verify-email?token=abc')).toBe(
      '/api/auth/verify-email?[REDACTED]',
    );
    expect(sanitizeLogUrl('/api/verify/CSI-123?sig=hmac')).toBe('/api/verify/CSI-123?[REDACTED]');
  });

  it('redacts sensitive query parameters on general routes while preserving benign filters', () => {
    const result = sanitizeLogUrl('/api/events?category=workshop&token=secret-jwt&page=2');
    expect(result).toBe('/api/events?category=workshop&token=%5BREDACTED%5D&page=2');
  });

  it('leaves URLs without query parameters unchanged', () => {
    expect(sanitizeLogUrl('/api/me/id-card')).toBe('/api/me/id-card');
    expect(sanitizeLogUrl(undefined)).toBeUndefined();
  });

  it('sanitizes query objects for sensitive routes and sensitive keys', () => {
    expect(
      sanitizeLogQuery({ token: 'abc', foo: 'bar' }, '/api/auth/verify-email?token=abc&foo=bar'),
    ).toEqual({
      token: '[REDACTED]',
      foo: '[REDACTED]',
    });

    expect(
      sanitizeLogQuery({ category: 'ai', email: 'student@gcet.ac.in' }, '/api/events?category=ai'),
    ).toEqual({
      category: 'ai',
      email: '[REDACTED]',
    });
  });
});
