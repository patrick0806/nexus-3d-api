import { Module } from '@nestjs/common';
import { OrderRepository, PaymentRepository, ProductRepository, ProductVariantRepository } from '@shared/repository';
import { FakePaymentProvider, FakeShippingProvider } from '@shared/providers';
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
@Module({ controllers: [CheckoutController, QuoteShippingController, ListOrdersController, FindOrderByIdController, UpdateOrderStatusController], providers: [CheckoutService, QuoteShippingService, ListOrdersService, FindOrderByIdService, UpdateOrderStatusService, OrderRepository, PaymentRepository, ProductRepository, ProductVariantRepository, FakeShippingProvider, FakePaymentProvider, UserPolicy] })
export class OrdersModule {}
