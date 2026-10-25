import { Module } from '@nestjs/common';
import {
  OrderRepository,
  PaymentRepository,
  ProductRepository,
  ProductVariantRepository,
  CouponRepository,
} from '@shared/repository';
import {
  MercadoPagoPaymentProvider,
  FakeShippingProvider,
  MelhorEnvioShippingProvider,
  SHIPPING_PROVIDER,
} from '@shared/providers';
import { MercadoPagoHttpModule } from '@shared/providers/mercado-pago-http.module';
import { CheckoutController } from './contexts/checkout/checkout.controller';
import { CheckoutService } from './contexts/checkout/checkout.service';
import { QuoteShippingController } from './contexts/quoteShipping/quoteShipping.controller';
import { QuoteShippingService } from './contexts/quoteShipping/quoteShipping.service';
import { ListOrdersController } from './contexts/list/list.controller';
import { ListOrdersService } from './contexts/list/list.service';
import { FindOrderByIdController } from './contexts/findById/findById.controller';
import { FindOrderByIdService } from './contexts/findById/findById.service';
import { UpdateOrderStatusController } from './contexts/updateStatus/updateStatus.controller';
import { UpdateOrderStatusService } from './contexts/updateStatus/updateStatus.service';
import { UserPolicy } from '@shared/polices';
import { CancelOrderController } from './contexts/cancel/cancel.controller';
import { CancelOrderService } from './contexts/cancel/cancel.service';
import { UpdateTrackingController } from './contexts/updateTracking/updateTracking.controller';
import { UpdateTrackingService } from './contexts/updateTracking/updateTracking.service';
import { OrderNotificationMailer } from '@shared/mail/orderNotification.mailer';
import { UsersRepository } from '@shared/repository';
import { MelhorEnvioHttpModule } from '@shared/providers/melhor-envio-http.module';
import { QuoteShippingAuthController } from './contexts/quoteShipping/quoteShipping-auth.controller';
import { ShippingController } from './contexts/shipping/shipping.controller';
import { ShippingService } from './contexts/shipping/shipping.service';
@Module({
  imports: [MercadoPagoHttpModule, MelhorEnvioHttpModule],
  controllers: [
    CheckoutController,
    QuoteShippingController,
    QuoteShippingAuthController,
    ShippingController,
    ListOrdersController,
    FindOrderByIdController,
    UpdateOrderStatusController,
    CancelOrderController,
    UpdateTrackingController,
  ],
  providers: [
    CheckoutService,
    QuoteShippingService,
    ListOrdersService,
    FindOrderByIdService,
    UpdateOrderStatusService,
    CancelOrderService,
    UpdateTrackingService,
    ShippingService,
    OrderRepository,
    PaymentRepository,
    ProductRepository,
    ProductVariantRepository,
    UsersRepository,
    CouponRepository,
    FakeShippingProvider,
    MelhorEnvioShippingProvider,
    { provide: SHIPPING_PROVIDER, useExisting: MelhorEnvioShippingProvider },
    MercadoPagoPaymentProvider,
    OrderNotificationMailer,
    UserPolicy,
  ],
})
export class OrdersModule {}
