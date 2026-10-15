import 'dotenv/config';
import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from '@nestjs/config';
import { EnviromentSchema } from '@shared/interfaces/index.js';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { UserRepository } from '@shared/repository/user.repository.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: EnviromentSchema,
    }),
    DrizzleModule.forRoot({
      drizzle,
      connection: process.env.DATABASE_URL,
    })
  ],
  controllers: [AppController],
  providers: [AppService, UserRepository],
})
export class AppModule { }
