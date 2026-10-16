import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { FastifyRequest, FastifyReply } from 'fastify';

import { HEADERS } from '@shared/constants';
import { ValidationException } from '@shared/exceptions';
import { getHeader } from '@shared/utils';

import { ExceptionDetail, Exception } from './exception';

@Catch(ValidationException)
export class ValidationExceptionFilter implements ExceptionFilter {
  private logger = new Logger("Validate Exception Filter");
  catch(exception: ValidationException, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const request = context.getRequest<FastifyRequest>();
    const response = context.getResponse<FastifyReply>();
    const transactionId = getHeader(request.headers, HEADERS.TRANSACTION_ID);

    const exceptionDeatils = new ExceptionDetail(
      'Invalid fields',
      exception.fields,
    );
    const exceptionResponse = new Exception(
      HttpStatus.BAD_REQUEST,
      'Bad Request',
      request.url,
      transactionId,
      'Invalid fields send in request',
      [exceptionDeatils],
    );

    this.logger.error(
      {
        code: exception.error,
        message: exception.message,
        details: exceptionDeatils,
        level: 'warn',
        timestamp: new Date().toISOString(),
        method: request.method,
        path: request.url,
        statusCode: HttpStatus.BAD_REQUEST,
        transactionId,
      },
    );

    response.code(HttpStatus.BAD_REQUEST).send(exceptionResponse);
  }
}
