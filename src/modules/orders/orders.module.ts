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
} from '@shared/providers';
import { MercadoPagoHttpModule } from '@shared/providers/mercado-pago-http.module';
import { ShippingModule } from '@modules/shipping/shipping.module';
import { CheckoutController } from './contexts/checkout/checkout.controller';
import { CheckoutService } from './contexts/checkout/checkout.service';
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
import { UpdateOrderAddressController } from './contexts/updateAddress/updateAddress.controller';
import { UpdateOrderAddressService } from './contexts/updateAddress/updateAddress.service';
@Module({
  imports: [MercadoPagoHttpModule, ShippingModule],
  controllers: [
    CheckoutController,
    ListOrdersController,
    FindOrderByIdController,
    UpdateOrderStatusController,
    CancelOrderController,
    UpdateTrackingController,
    UpdateOrderAddressController,
  ],
  providers: [
    CheckoutService,
    ListOrdersService,
    FindOrderByIdService,
    UpdateOrderStatusService,
    CancelOrderService,
    UpdateTrackingService,
    UpdateOrderAddressService,
    OrderRepository,
    PaymentRepository,
    ProductRepository,
    ProductVariantRepository,
    UsersRepository,
    CouponRepository,
    MercadoPagoPaymentProvider,
    OrderNotificationMailer,
    UserPolicy,
  ],
})
export class OrdersModule {}
