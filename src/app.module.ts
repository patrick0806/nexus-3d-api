import 'dotenv/config';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { FileTemplateEngine, LogMailTransport, MailModule } from '@nestjs/mail';
import { EnviromentSchema } from '@shared/interfaces';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { AuthModule } from '@modules/auth/auth.module';
import { UsersModule } from '@modules/users/users.module';
import { AuthenticationModule } from '@nestjs/authentication';
import { join } from 'node:path';
import { RouterModule } from '@nestjs/core';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: EnviromentSchema,
    }),
    DrizzleModule.forRoot({
      drizzle,
      connection: process.env.DATABASE_URL,
    }),
    MailModule.forRootAsync({
      inject: [ConfigService],
      useFactory: () => ({
        from: "noreply@yourapp.com",// replace this before production
        transport: new LogMailTransport(),// Enable resend in prod
        template: new FileTemplateEngine({ dir: join(import.meta.dirname, 'shared/mail/templates') })

      }),
    }),
    AuthenticationModule.forRoot({
      session: {
        absoluteTtl: '7d',
        idleTtl: '3d',
      },
      emailVerification: { url: process.env.EMAIL_VERIFICATION_URL || 'http://localhost:3000/verify-email' },
    }),
    AuthModule,
    UsersModule,
    RouterModule.register([
      { path: 'auth', module: AuthModule },
      { path: 'users', module: UsersModule }
    ])
  ],
  controllers: [],
  providers: [],
})
export class AppModule { }
