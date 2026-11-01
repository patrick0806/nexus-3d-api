import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HttpClientModule } from '@nestjs/http-client';
import type { EnviromentVariables } from '@shared/interfaces';

@Module({
  imports: [
    HttpClientModule.registerAsync({
      name: 'melhor-envio',
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnviromentVariables>) => ({
        baseUrl:
          config.get('MELHOR_ENVIO_BASE_URL', {
            infer: true,
          }) ?? 'https://sandbox.melhorenvio.com.br',
        headers: {
          Accept: 'application/json',
          'User-Agent':
            config.get('MELHOR_ENVIO_USER_AGENT', {
              infer: true,
            }) ?? 'Geeknizado (contato técnico)',
        },
        timeout: '15s',
        retry: { attempts: 2 },
        throwOnHttpError: false,
      }),
    }),
  ],
  exports: [HttpClientModule],
})
export class MelhorEnvioHttpModule {}
