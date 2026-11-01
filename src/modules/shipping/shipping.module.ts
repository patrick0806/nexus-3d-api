import { Module } from '@nestjs/common';
import { AdminPolicy } from '@shared/polices';
import { MelhorEnvioHttpModule } from '@shared/providers/melhor-envio-http.module';
import {
  MelhorEnvioShippingProvider,
  SHIPPING_PROVIDER,
} from '@shared/providers';
import {
  OrderRepository,
  ProductRepository,
  ProductVariantRepository,
} from '@shared/repository';
import { QuoteShippingController } from './contexts/quote/quote.controller';
import { QuoteShippingService } from './contexts/quote/quote.service';
import { ShippingAuthController } from './contexts/auth/auth.controller';
import { ShippingController } from './contexts/shipment/shipment.controller';
import { ShippingService } from './contexts/shipment/shipment.service';

@Module({
  imports: [MelhorEnvioHttpModule],
  controllers: [
    QuoteShippingController,
    ShippingAuthController,
    ShippingController,
  ],
  providers: [
    AdminPolicy,
    QuoteShippingService,
    ShippingService,
    MelhorEnvioShippingProvider,
    OrderRepository,
    ProductRepository,
    ProductVariantRepository,
    { provide: SHIPPING_PROVIDER, useExisting: MelhorEnvioShippingProvider },
  ],
  exports: [SHIPPING_PROVIDER],
})
export class ShippingModule {}
