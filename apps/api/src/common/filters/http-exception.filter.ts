import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Response } from 'express';

type ErrorPayload = {
  error: string;
  message: string;
  details?: Array<{ field: string; message: string }>;
};

type ErrorLike = Error & { code?: string; message: string };

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      response.status(status).json(this.mapHttpException(exception));
      return;
    }

    const prismaError = exception as ErrorLike;
    if (prismaError?.code === 'P2002') {
      response.status(HttpStatus.CONFLICT).json({
        error: 'CONFLICT',
        message: 'Email is already registered',
      });
      return;
    }

    if (exception instanceof Error) {
      this.logger.error(exception.message, exception.stack);
    } else {
      this.logger.error('Unexpected non-error exception thrown');
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Unexpected server error',
    });
  }

  private mapHttpException(exception: HttpException): ErrorPayload {
    const status = exception.getStatus();
    const response = exception.getResponse();

    if (
      typeof response === 'object' &&
      response !== null &&
      'error' in response &&
      'message' in response
    ) {
      const typedResponse = response as ErrorPayload;
      return typedResponse.details
        ? {
            error: typedResponse.error,
            message: typedResponse.message,
            details: typedResponse.details,
          }
        : { error: typedResponse.error, message: typedResponse.message };
    }

    const message = Array.isArray((response as { message?: unknown })?.message)
      ? String((response as { message: unknown[] }).message[0])
      : typeof response === 'string'
        ? response
        : ((response as { message?: string })?.message ??
          'Unexpected server error');

    return {
      error: this.errorCodeFromStatus(status),
      message,
    };
  }

  private errorCodeFromStatus(status: number): string {
    switch (status) {
      case 400:
        return 'VALIDATION_ERROR';
      case 401:
        return 'UNAUTHORIZED';
      case 403:
        return 'FORBIDDEN';
      case 404:
        return 'NOT_FOUND';
      case 409:
        return 'CONFLICT';
      default:
        return 'INTERNAL_SERVER_ERROR';
    }
  }
}
