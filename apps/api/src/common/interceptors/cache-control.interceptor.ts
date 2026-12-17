import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { Response, Request } from 'express';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator.js';
import { NO_STORE_KEY } from '../decorators/no-store.decorator.js';

/**
 * TASK-049 / F35: Ensures all authenticated and @NoStore() credential endpoints
 * emit explicit `Cache-Control: no-store, private` directives on successful responses.
 */
@Injectable()
export class CacheControlInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const res = http.getResponse<Response>();
    const req = http.getRequest<Request & { user?: unknown }>();

    const isNoStore = this.reflector.getAllAndOverride<boolean>(NO_STORE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const shouldPreventCaching = Boolean(isNoStore) || !isPublic || Boolean(req?.user);

    if (shouldPreventCaching && res && !res.headersSent) {
      if (typeof res.setHeader === 'function' && !res.getHeader?.('Cache-Control')) {
        res.setHeader('Cache-Control', 'no-store, private');
        res.setHeader('Pragma', 'no-cache');
      }
    }

    return next.handle();
  }
}
