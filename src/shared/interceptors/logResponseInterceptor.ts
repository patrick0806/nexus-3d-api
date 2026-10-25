import {
    type CallHandler,
    type ExecutionContext,
    Injectable,
    Logger,
    type NestInterceptor,
} from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { map, Observable } from 'rxjs';

import { HEADERS } from '@shared/constants';
import { getHeader } from '@shared/utils';

@Injectable()
export class LogResponseInterceptor implements NestInterceptor {
    private logger = new Logger('Success Request Interceptor');

    intercept(
        context: ExecutionContext,
        next: CallHandler<any>,
    ): Observable<any> | Promise<Observable<any>> {
        return next.handle().pipe(
            map((params) => {
                const request = context.switchToHttp().getRequest<FastifyRequest>();

                if (!request.url.includes('health')) {
                    this.logger.log(
                        {
                            category: 'http.request.success',
                            //...params,
                            level: 'info',
                            timestamp: new Date().toISOString(),
                            transactionId: getHeader(request.headers, HEADERS.TRANSACTION_ID),
                            path: request.url,
                            method: request.method,
                            statusCode: 200,
                        },
                    );
                }

                return params?.data || params;
            }),
        );
    }
}
