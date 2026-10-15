import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { ConfigModule } from '@nestjs/config';
import { EnviromentSchema } from '@shared/interfaces/index.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: EnviromentSchema,
    })
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }
