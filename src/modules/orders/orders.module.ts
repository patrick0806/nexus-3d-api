import { Module } from '@nestjs/common';
import { OrderRepository, PaymentRepository, ProductRepository, ProductVariantRepository } from '@shared/repository';
import { FakePaymentProvider, FakeShippingProvider } from '@shared/providers';
import { CheckoutController } from './contexts/checkout/checkout.controller';
import { CheckoutService } from './contexts/checkout/checkout.service';
import { QuoteShippingController } from './contexts/quoteShipping/quoteShipping.controller';
import { QuoteShippingService } from './contexts/quoteShipping/quoteShipping.service';
@Module({ controllers: [CheckoutController, QuoteShippingController], providers: [CheckoutService, QuoteShippingService, OrderRepository, PaymentRepository, ProductRepository, ProductVariantRepository, FakeShippingProvider, FakePaymentProvider] })
export class OrdersModule {}
