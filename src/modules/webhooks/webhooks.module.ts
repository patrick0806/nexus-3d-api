import { Module } from '@nestjs/common';
import { PaymentRepository } from '@shared/repository';
import {
  EnvProviderService,
  MercadoPagoPaymentProvider,
} from '@shared/providers';
import { MercadoPagoWebhookController } from '@modules/orders/contexts/webhook/mercadoPagoWebhook.controller';
import { MercadoPagoWebhookService } from '@modules/orders/contexts/webhook/mercadoPagoWebhook.service';

@Module({
  controllers: [MercadoPagoWebhookController],
  providers: [
    MercadoPagoWebhookService,
    MercadoPagoPaymentProvider,
    EnvProviderService,
    PaymentRepository,
  ],
})
export class WebhooksModule {}
