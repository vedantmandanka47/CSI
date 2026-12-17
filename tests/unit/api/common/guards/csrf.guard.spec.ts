import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { CsrfGuard } from '../../../../../apps/api/src/common/guards/csrf.guard.js';
import { CSRF_EXEMPT_KEY } from '../../../../../apps/api/src/common/decorators/csrf-exempt.decorator.js';
import { signCsrfToken } from '../../../../../apps/api/src/common/crypto/tokens.js';
import { env } from '../../../../../apps/api/src/config/env.js';
import { Request } from 'express';

describe('CsrfGuard (ARCH-14, SEC-04, AUD-SEC-02)', () => {
  let guard: CsrfGuard;
  let reflector: Reflector;
  let mockRequest: Partial<Request>;
  let mockContext: ExecutionContext;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new CsrfGuard(reflector);
    mockRequest = {
      method: 'GET',
      headers: {},
      cookies: {},
    };
    mockContext = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: () => mockRequest,
      }),
    } as unknown as ExecutionContext;
  });

  it('allows safe HTTP methods (GET, HEAD, OPTIONS) unconditionally', () => {
    mockRequest.method = 'GET';
    expect(guard.canActivate(mockContext)).toBe(true);

    mockRequest.method = 'HEAD';
    expect(guard.canActivate(mockContext)).toBe(true);

    mockRequest.method = 'OPTIONS';
    expect(guard.canActivate(mockContext)).toBe(true);
  });

  it('allows mutating requests if route is explicitly marked with @ExemptCsrf', () => {
    mockRequest.method = 'POST';
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === CSRF_EXEMPT_KEY) return true;
      return false;
    });

    expect(guard.canActivate(mockContext)).toBe(true);
  });

  it('strictly enforces CSRF on mutating requests when @ExemptCsrf is missing (AUD-SEC-02)', () => {
    mockRequest.method = 'POST';
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);

    expect(() => guard.canActivate(mockContext)).toThrow(ForbiddenException);
  });

  it('throws ForbiddenException (CSRF_INVALID) on POST when cookies or header are missing', () => {
    mockRequest.method = 'POST';
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);

    expect(() => guard.canActivate(mockContext)).toThrow(ForbiddenException);
    try {
      guard.canActivate(mockContext);
    } catch (err: unknown) {
      const res = (err as ForbiddenException).getResponse() as Record<string, unknown>;
      expect(res.code).toBe('CSRF_INVALID');
    }
  });

  it('throws ForbiddenException when header token does not match csi_csrf cookie', () => {
    mockRequest.method = 'POST';
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    mockRequest.cookies = { csi_csrf: 'token-abc' };
    mockRequest.headers = { 'x-csrf-token': 'token-wrong' };

    expect(() => guard.canActivate(mockContext)).toThrow(ForbiddenException);
  });

  it('rejects matching but unsigned/forged CSRF token (TASK-047)', () => {
    mockRequest.method = 'POST';
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    mockRequest.cookies = { csi_csrf: 'unsigned-forged-token' };
    mockRequest.headers = { 'x-csrf-token': 'unsigned-forged-token' };

    expect(() => guard.canActivate(mockContext)).toThrow(ForbiddenException);
  });

  it('allows POST when x-csrf-token header matches HMAC-signed csi_csrf cookie', () => {
    const signedToken = signCsrfToken(env.CSRF_SECRET);
    mockRequest.method = 'POST';
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    mockRequest.cookies = { csi_csrf: signedToken };
    mockRequest.headers = { 'x-csrf-token': signedToken };

    expect(guard.canActivate(mockContext)).toBe(true);
  });

  it('allows POST when x-csrf-token header matches HMAC-signed __Host-csi_csrf cookie', () => {
    const signedToken = signCsrfToken(env.CSRF_SECRET);
    mockRequest.method = 'POST';
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    mockRequest.cookies = { '__Host-csi_csrf': signedToken };
    mockRequest.headers = { 'x-csrf-token': signedToken };

    expect(guard.canActivate(mockContext)).toBe(true);
  });
});
