import { MonitoringService } from '@/modules/monitoring/services/monitoring.service';
import {
  BetterAuth,
  InjectBetterAuth,
} from '@/shared/auth/providers/better-auth.provider';
import { getSessionFromRequest } from '@/shared/auth/utils/get-session-from-request';
import { ErrorCode, resolveErrorCode } from '@/shared/errors/error-code';
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Injectable,
  Optional,
} from '@nestjs/common';
import { Request, Response } from 'express';

type AuthenticatedRequest = Request & {
  session?: {
    user?: {
      id?: string;
    };
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

@Catch()
@Injectable()
export class MonitoringExceptionFilter implements ExceptionFilter {
  constructor(
    private readonly monitoringService: MonitoringService,
    @Optional() @InjectBetterAuth private readonly betterAuth?: BetterAuth,
  ) {}

  async catch(exception: unknown, host: ArgumentsHost): Promise<void> {
    if (host.getType() !== 'http') {
      throw exception;
    }

    const ctx = host.switchToHttp();
    const request = ctx.getRequest<AuthenticatedRequest>();
    const response = ctx.getResponse<Response>();

    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const userId = await this.extractUserId(request);
      const { message, stack } = this.extractErrorDetails(exception);

      await this.monitoringService.recordBackendError({
        statusCode,
        method: request.method,
        path: request.originalUrl ?? request.url ?? '/',
        message,
        stack,
        userId,
      });
    }

    if (response.headersSent) {
      return;
    }

    // A deliberate 502/503 carries a message written for the user (e.g. a
    // failed invitation e-mail); a 500 never does, so it is masked like an
    // unhandled error.
    if (isHttpException && statusCode !== HttpStatus.INTERNAL_SERVER_ERROR) {
      const exceptionResponse = exception.getResponse();
      if (typeof exceptionResponse === 'string') {
        response.status(statusCode).json({
          statusCode,
          code: resolveErrorCode(statusCode),
          message: exceptionResponse,
        });
      } else if (isRecord(exceptionResponse)) {
        response.status(statusCode).json({
          ...exceptionResponse,
          statusCode,
          code: resolveErrorCode(statusCode, exceptionResponse),
        });
      } else {
        response.status(statusCode).json({
          statusCode,
          code: resolveErrorCode(statusCode),
          message:
            statusCode >= HttpStatus.INTERNAL_SERVER_ERROR
              ? 'Internal server error'
              : exception.message,
        });
      }
      return;
    }

    // Never leak internal error messages or stack traces to clients.
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      code: ErrorCode.INTERNAL_ERROR,
      message: 'Internal server error',
    });
  }

  private async extractUserId(
    request: AuthenticatedRequest,
  ): Promise<string | null> {
    const existingId = request.session?.user?.id;
    if (existingId) {
      return existingId;
    }
    if (!this.betterAuth || !request.headers?.cookie) {
      return null;
    }
    try {
      const session = await getSessionFromRequest(request, this.betterAuth);
      return session?.user?.id ?? null;
    } catch {
      return null;
    }
  }

  private extractErrorDetails(exception: unknown): {
    message: string;
    stack: string | null;
  } {
    if (exception instanceof Error) {
      return {
        message: exception.message || exception.name || 'Internal server error',
        stack: exception.stack ?? null,
      };
    }
    return {
      message:
        typeof exception === 'string' ? exception : 'Internal server error',
      stack: null,
    };
  }
}
