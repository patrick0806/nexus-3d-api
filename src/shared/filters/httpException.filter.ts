import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';

import { HEADERS } from '@shared/constants';
import { getHeader } from '@shared/utils';

import { Exception } from './exception';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private logger = new Logger('General Http Filter');
  catch(
    exception: HttpException & { error: string; message: string },
    host: ArgumentsHost,
  ) {
    const context = host.switchToHttp();
    const request = context.getRequest<FastifyRequest>();
    const response = context.getResponse<FastifyReply>();
    const statusCode =
      Number(exception.getStatus()) || HttpStatus.INTERNAL_SERVER_ERROR;
    const transactionId = getHeader(request.headers, HEADERS.TRANSACTION_ID);

    const exceptionResponse = new Exception(
      statusCode,
      exception.error,
      request.url,
      transactionId,
      exception.message,
    );

    this.logger.error(
      {
        category:
          statusCode >= HttpStatus.INTERNAL_SERVER_ERROR
            ? 'http.request.error.5xx'
            : 'http.request.error.4xx',
        code: exception.error,
        message: exception.message,
        details: exceptionResponse,
        level:
          statusCode === HttpStatus.INTERNAL_SERVER_ERROR ? 'error' : 'warn',
        timestamp: new Date().toISOString(),
        method: request.method,
        path: request.url,
        statusCode,
        transactionId,
      },
    );

    response.code(statusCode).send(exceptionResponse);
  }
}
