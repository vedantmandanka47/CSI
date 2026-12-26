import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import { ZodError } from 'zod';
import { createErrorEnvelope, ErrorCode } from '@csi/shared';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const requestId =
      (request.headers['x-request-id'] as string) ||
      (response.getHeader('x-request-id') as string) ||
      'unknown-req';

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let code: string = ErrorCode.INTERNAL_SERVER_ERROR;
    let message = 'An unexpected server error occurred.';
    let fields: Record<string, string | string[]> = {};

    if (exception instanceof ZodError) {
      status = HttpStatus.BAD_REQUEST;
      code = ErrorCode.VALIDATION_ERROR;
      message = 'Validation failed';
      fields = {};
      for (const issue of exception.issues) {
        const path = issue.path.length > 0 ? issue.path.join('.') : '_all';
        fields[path] = issue.message;
      }
    } else if (exception instanceof HttpException) {
      status = exception.getStatus();
      const res = exception.getResponse();

      if (typeof res === 'string') {
        message = res;
        code = this.httpStatusToErrorCode(status);
      } else if (typeof res === 'object' && res !== null) {
        const obj = res as Record<string, unknown>;
        code = typeof obj.code === 'string' ? obj.code : this.httpStatusToErrorCode(status);
        message = typeof obj.message === 'string' ? obj.message : exception.message || message;
        fields =
          typeof obj.fields === 'object' && obj.fields !== null
            ? (obj.fields as Record<string, string | string[]>)
            : {};

        // NestJS validation pipe default shape: { message: string[] }
        if (Array.isArray(obj.message)) {
          message = 'Validation failed';
          code = ErrorCode.VALIDATION_ERROR;
          fields = { _all: obj.message as string[] };
        }
      }
    } else if (
      typeof exception === 'object' &&
      exception !== null &&
      (('status' in exception && typeof (exception as Record<string, unknown>).status === 'number') ||
        ('statusCode' in exception && typeof (exception as Record<string, unknown>).statusCode === 'number'))
    ) {
      const rawErr = exception as { status?: number; statusCode?: number; message?: string; type?: string };
      status = rawErr.status || rawErr.statusCode || HttpStatus.INTERNAL_SERVER_ERROR;
      if (status === HttpStatus.PAYLOAD_TOO_LARGE || rawErr.type === 'entity.too.large') {
        code = ErrorCode.ASSET_FILE_TOO_LARGE;
        message = 'Request payload exceeds the size limit for this route.';
      } else {
        code = this.httpStatusToErrorCode(status);
        message = rawErr.message || message;
      }
    } else if (this.isPrismaKnownRequestError(exception)) {
      const mapped = this.mapPrismaError(exception.code);
      status = mapped.status;
      code = mapped.code;
      message = mapped.message;
    }

    if (status >= 500) {
      this.logger.error('API request failed with status ' + status);
      reportFailure(status);
    }
    // ARCH-15: Never leak stack traces, SQL queries, or file paths
    // Set headers
    response.setHeader('X-Request-Id', requestId);
    response.setHeader('Content-Type', 'application/json');

    // Authenticated/error responses must never be cached (SEC-02, TASK-049)
    response.setHeader('Cache-Control', 'no-store, private');
    response.setHeader('Pragma', 'no-cache');

    response.status(status).json(createErrorEnvelope(code, message, fields));
  }

  private httpStatusToErrorCode(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return ErrorCode.VALIDATION_ERROR;
      case HttpStatus.UNAUTHORIZED:
        return ErrorCode.UNAUTHENTICATED;
      case HttpStatus.FORBIDDEN:
        return ErrorCode.FORBIDDEN;
      case HttpStatus.NOT_FOUND:
        return ErrorCode.NOT_FOUND;
      case HttpStatus.CONFLICT:
        return ErrorCode.CONFLICT;
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return ErrorCode.VALIDATION_ERROR;
      case HttpStatus.TOO_MANY_REQUESTS:
        return ErrorCode.RATE_LIMITED;
      case HttpStatus.PAYLOAD_TOO_LARGE:
        return ErrorCode.ASSET_FILE_TOO_LARGE;
      default:
        return ErrorCode.INTERNAL_SERVER_ERROR;
    }
  }

  private isPrismaKnownRequestError(exception: unknown): exception is { code: string } {
    return (
      typeof exception === 'object' &&
      exception !== null &&
      'code' in exception &&
      typeof (exception as Record<string, unknown>).code === 'string' &&
      /^P2\d{3}$/.test((exception as Record<string, unknown>).code as string)
    );
  }

  private mapPrismaError(prismaCode: string): {
    status: number;
    code: string;
    message: string;
  } {
    switch (prismaCode) {
      case 'P2002':
        return {
          status: HttpStatus.CONFLICT,
          code: ErrorCode.CONFLICT,
          message: 'A record with the provided unique value already exists.',
        };
      case 'P2025':
        return {
          status: HttpStatus.NOT_FOUND,
          code: ErrorCode.NOT_FOUND,
          message: 'Requested resource was not found.',
        };
      case 'P2003':
        return {
          status: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
          message: 'Invalid reference: related resource does not exist.',
        };
      case 'P2023':
        return {
          status: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
          message: 'Invalid identifier format.',
        };
      case 'P2000':
        return {
          status: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
          message: 'Provided value exceeds maximum allowed length.',
        };
      default:
        return {
          status: HttpStatus.BAD_REQUEST,
          code: ErrorCode.VALIDATION_ERROR,
          message: 'Database request constraint violation.',
        };
    }
  }
}

let nextReport = 0;
function reportFailure(status: number) {
  const webhook = process.env.CSI_ALERT_WEBHOOK;
  if (!webhook?.startsWith('https://') || Date.now() < nextReport) return;
  nextReport = Date.now() + 60000;
  void fetch(webhook, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(4000),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ service: 'csi-api', event: 'server_error', status }),
  }).then(async response => {
    await response.body?.cancel();
    if (!response.ok) throw Error();
  }).catch(() => Logger.warn('API alert delivery failed'));
}
