import './instrument';
import { SentryGlobalFilter } from '@sentry/nestjs/setup';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify';
import { StandardSchemaValidationPipe, VersioningType } from '@nestjs/common';
import { ValidationException } from '@shared/exceptions';
import { ValidationExceptionFilter } from '@shared/filters/validationException.filter';
import { HttpExceptionFilter } from '@shared/filters';
import { EnviromentStage } from '@shared/interfaces';
import { DocumentationConfig } from '@config/documentation/documentation.config';
import { LogResponseInterceptor } from '@shared/interceptors/logResponseInterceptor';
import { BetterStackLogger } from '@shared/logging/betterStackLogger';

async function bootstrap() {
  const logger = new BetterStackLogger();
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
    { logger },
  );

  app.enableShutdownHooks();
  app.setGlobalPrefix('/api');
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });

  const documentationConfig = new DocumentationConfig();
  documentationConfig.setupApiReference(`/api/docs`, app);

  app.useGlobalPipes(
    new StandardSchemaValidationPipe({
      exceptionFactory: (issues) => new ValidationException(issues),
    }),
  );
  app.useGlobalFilters(
    new ValidationExceptionFilter(),
    new HttpExceptionFilter(),
    new SentryGlobalFilter(app.getHttpAdapter()),
  );
  app.useGlobalInterceptors(new LogResponseInterceptor());

  app.useSecurityHeaders();
  app.enableCsrfProtection();
  app.enableCors({
    origin:
      process.env.NODE_ENV === EnviromentStage.PRODUCTION
        ? 'https://geeknizado.com.br'
        : '*',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  });

  await app.listen(process.env.PORT ?? 3005, '0.0.0.0');
}
await bootstrap();
