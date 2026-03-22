import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

type ErrorBody = {
  statusCode: number;
  message: string | string[];
  path: string;
  code?: string;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<Request>();
    const response = ctx.getResponse<Response>();

    const body = this.toErrorBody(exception, request.url);
    response.status(body.statusCode).json(body);
  }

  private toErrorBody(exception: unknown, path: string): ErrorBody {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const res = exception.getResponse();
      if (typeof res === 'string') {
        return { statusCode, message: res, path };
      }
      if (typeof res === 'object' && res !== null) {
        const r = res as {
          message?: string | string[];
          code?: string;
        };
        const message =
          r.message ??
          (typeof exception.message === 'string'
            ? exception.message
            : (HttpStatus[statusCode] ?? 'Error'));
        const code = typeof r.code === 'string' ? r.code : undefined;
        return { statusCode, message, path, ...(code ? { code } : {}) };
      }
      return { statusCode, message: exception.message, path };
    }

    if (exception instanceof Error) {
      this.logger.error(exception.stack);
    } else {
      this.logger.error(exception);
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
      path,
    };
  }
}
