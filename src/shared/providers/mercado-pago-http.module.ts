import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { HttpClientModule } from '@nestjs/http-client';
import type { EnviromentVariables } from '@shared/interfaces';

@Module({
  imports: [
    HttpClientModule.registerAsync({
      name: 'mercado-pago',
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<EnviromentVariables>) => ({
        baseUrl: configService.getOrThrow('MERCADO_PAGO_BASE_URL', {
          infer: true,
        }),
        headers: {
          Authorization: `Bearer ${configService.getOrThrow(
            'MERCADO_PAGO_ACCESS_TOKEN',
            { infer: true },
          )}`,
          Accept: 'application/json',
        },
        timeout: '10s',
        retry: { attempts: 3 },
        // The provider needs the response body to log Mercado Pago's
        // validation details before translating the error for the API.
        throwOnHttpError: false,
      }),
    }),
  ],
  exports: [HttpClientModule],
})
export class MercadoPagoHttpModule {}
