import { Module } from '@nestjs/common';
import { PaymentRepository } from '@shared/repository';
import {
  EnvProviderService,
  MercadoPagoPaymentProvider,
} from '@shared/providers';
import { MercadoPagoHttpModule } from '@shared/providers/mercado-pago-http.module';
import { MercadoPagoWebhookController } from '@modules/webhooks/contexts/mercado-pago/mercadoPagoWebhook.controller';
import { MercadoPagoWebhookService } from '@modules/webhooks/contexts/mercado-pago/mercadoPagoWebhook.service';

@Module({
  imports: [MercadoPagoHttpModule],
  controllers: [MercadoPagoWebhookController],
  providers: [
    EnvProviderService,
    MercadoPagoWebhookService,
    MercadoPagoPaymentProvider,
    PaymentRepository,
  ],
})
export class WebhooksModule { }
