import { ExecutionContext, CallHandler } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { of } from 'rxjs';
import { CacheControlInterceptor } from '../../../../../apps/api/src/common/interceptors/cache-control.interceptor.js';
import { IS_PUBLIC_KEY } from '../../../../../apps/api/src/common/decorators/public.decorator.js';
import { NO_STORE_KEY } from '../../../../../apps/api/src/common/decorators/no-store.decorator.js';

describe('CacheControlInterceptor (TASK-049 / F35)', () => {
  let interceptor: CacheControlInterceptor;
  let reflector: Reflector;
  let headers: Record<string, string>;
  let mockReq: { user?: unknown };
  let mockContext: ExecutionContext;
  let mockNext: CallHandler;

  beforeEach(() => {
    reflector = new Reflector();
    interceptor = new CacheControlInterceptor(reflector);
    headers = {};
    mockReq = {};

    const mockRes = {
      headersSent: false,
      setHeader: jest.fn((k: string, v: string) => {
        headers[k] = v;
      }),
      getHeader: jest.fn((k: string) => headers[k]),
    };

    mockContext = {
      getType: () => 'http',
      getHandler: () => (() => undefined),
      getClass: () => (class DummyController {}),
      switchToHttp: () => ({
        getResponse: () => mockRes,
        getRequest: () => mockReq,
      }),
    } as unknown as ExecutionContext;

    mockNext = {
      handle: () => of({ ok: true }),
    };
  });

  it('sets Cache-Control: no-store, private on authenticated (non-@Public) endpoints', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);

    interceptor.intercept(mockContext, mockNext);

    expect(headers['Cache-Control']).toBe('no-store, private');
    expect(headers['Pragma']).toBe('no-cache');
  });

  it('sets Cache-Control: no-store, private on @Public endpoints decorated with @NoStore()', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === NO_STORE_KEY) return true;
      if (key === IS_PUBLIC_KEY) return true;
      return false;
    });

    interceptor.intercept(mockContext, mockNext);

    expect(headers['Cache-Control']).toBe('no-store, private');
    expect(headers['Pragma']).toBe('no-cache');
  });

  it('does not force no-store on @Public endpoints without @NoStore() or authenticated user', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === IS_PUBLIC_KEY) return true;
      return false;
    });

    interceptor.intercept(mockContext, mockNext);

    expect(headers['Cache-Control']).toBeUndefined();
  });

  it('preserves an explicit Cache-Control header already set on the response', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(false);
    headers['Cache-Control'] = 'private, max-age=60';

    interceptor.intercept(mockContext, mockNext);

    expect(headers['Cache-Control']).toBe('private, max-age=60');
  });
});
