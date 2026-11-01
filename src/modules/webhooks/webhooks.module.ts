import { Module } from '@nestjs/common';
import {
  OrderRepository,
  PaymentRepository,
  UsersRepository,
  WebhookEventRepository,
} from '@shared/repository';
import { OrderNotificationMailer } from '@shared/mail/orderNotification.mailer';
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
    WebhookEventRepository,
    OrderRepository,
    UsersRepository,
    OrderNotificationMailer,
  ],
})
export class WebhooksModule {}
