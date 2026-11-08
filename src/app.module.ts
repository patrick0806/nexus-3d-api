import 'dotenv/config';
import { APP_GUARD, APP_PIPE } from '@nestjs/core';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  FileTemplateEngine,
  LogMailTransport,
  MailModule,
  ResendTransport,
} from '@nestjs/mail';
import { ThrottlerModule, minutes } from '@nestjs/throttler';
import { EnviromentSchema, EnviromentStage } from '@shared/interfaces';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { AuthModule } from '@modules/auth/auth.module';
import { UsersModule } from '@modules/users/users.module';
import { AuthenticationModule } from '@nestjs/authentication';
import { join } from 'node:path';
import { RouterModule } from '@nestjs/core';
import { AuthThrottlerGuard } from '@shared/guards/authThrottle.guard';
import { DrizzleAuthenticationStore } from '@shared/providers/authentication.store';
import { CategoryModule } from '@modules/categories/category.module';
import { AuthorizationModule } from '@nestjs/authorization';
import { dbRelations } from '@config/database/schema/relations';
import { ProductModule } from '@modules/products/products.module';
import { OrdersModule } from '@modules/orders/orders.module';
import { ShippingModule } from '@modules/shipping/shipping.module';
import { CouponsModule } from '@modules/coupons/coupons.module';
import { WebhooksModule } from '@modules/webhooks/webhooks.module';
import { IdempotencyModule } from '@nestjs/idempotency';
import { DrizzleIdempotencyStore } from '@shared/providers';
import { HealthModule } from '@modules/health/health.module';
import { MetricsModule } from '@modules/metrics/metrics.module';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { NotificationsModule } from '@modules/notifications/notifications.module';
import { SentryModule } from '@sentry/nestjs/setup';
import { CepModule } from '@modules/cep/cep.module';
import { ThemeModule } from '@modules/themes/theme.module';
import { AdminModule } from '@modules/admin/admin.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: EnviromentSchema,
    }),
    SentryModule.forRoot(),
    EventEmitterModule.forRoot(),
    DrizzleModule.forRoot({
      drizzle,
      connection: process.env.DATABASE_URL,
      relations: dbRelations,
    }),
    ThrottlerModule.forRoot([{ ttl: minutes(1), limit: 100 }]),
    MailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        from: configService.getOrThrow<string>('MAIL_FROM'),
        transport:
          configService.getOrThrow<string>('NODE_ENV') ===
            EnviromentStage.DEVELOPMENT ||
          configService.getOrThrow('NODE_ENV') === EnviromentStage.TEST
            ? new LogMailTransport()
            : new ResendTransport({
                apiKey: configService.getOrThrow<string>('RESEND_API_KEY'),
              }),
        templates: new FileTemplateEngine({
          dir: join(process.cwd(), 'src/shared/mail/templates'),
          layout: 'layout',
        }),
      }),
    }),
    IdempotencyModule.forRoot({
      scope: { http: (request) => request.user?.id },
      storeTimeout: '10s',
    }),
    AuthenticationModule.forRoot({
      session: {
        absoluteTtl: '7d',
        idleTtl: '3d',
      },
      mfa: {
        encryption: {
          keys: [process.env.MFA_ENCRYPTION_KEY!],
        },
        issuer: 'Nexus 3D',
        pendingTtl: '10m',
        maxAttempts: 5,
        lockoutWindow: '15m',
        recoveryCodes: 10,
      },
      emailVerification: {
        url: process.env.APP_URL + '/verificar-email',
      },
      passwordReset: { url: `${process.env.APP_URL}/redefinir-senha` },
    }),
    AuthorizationModule.forRoot(),
    AuthModule,
    CategoryModule,
    ThemeModule,
    AdminModule,
    ProductModule,
    UsersModule,
    OrdersModule,
    ShippingModule,
    CouponsModule,
    WebhooksModule,
    HealthModule,
    MetricsModule,
    NotificationsModule,
    CepModule,
    RouterModule.register([
      { path: 'auth', module: AuthModule },
      { path: 'categories', module: CategoryModule },
      { path: 'themes', module: ThemeModule },
      { path: 'products', module: ProductModule },
      { path: 'users', module: UsersModule },
      { path: 'orders', module: OrdersModule },
      { path: 'shipping', module: ShippingModule },
      { path: 'coupons', module: CouponsModule },
      { path: 'metrics', module: MetricsModule },
      { path: 'cep', module: CepModule },
      { path: 'admins', module: AdminModule },
    ]),
  ],
  controllers: [],
  providers: [
    DrizzleAuthenticationStore,
    DrizzleIdempotencyStore,
    { provide: APP_GUARD, useClass: AuthThrottlerGuard },
  ],
})
export class AppModule {}
