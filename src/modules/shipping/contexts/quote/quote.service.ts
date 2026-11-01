import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { SHIPPING_PROVIDER, type ShippingProvider } from '@shared/providers';
import {
  ProductRepository,
  ProductVariantRepository,
} from '@shared/repository';
import type { QuoteShippingDTO } from './quote.schema';

@Injectable()
export class QuoteShippingService {
  constructor(
    @Inject(SHIPPING_PROVIDER)
    private readonly shippingProvider: ShippingProvider,
    private readonly variantRepository: ProductVariantRepository,
    private readonly productRepository: ProductRepository,
  ) {}

  async execute({ zipCode, items, ...shipping }: QuoteShippingDTO) {
    const products = await Promise.all(
      items.map(async ({ variantId, quantity }) => {
        const variant = await this.variantRepository.findById(variantId);
        if (!variant || variant.status !== 'ACTIVE') {
          throw new NotFoundException(
            `Variant with id: ${variantId} not found`,
          );
        }
        const product = await this.productRepository.findById(
          variant.productId,
        );
        if (!product || product.status !== 'ACTIVE') {
          throw new NotFoundException(
            `Product for variant ${variantId} not found`,
          );
        }
        return {
          id: variant.sku,
          width: Number(product.width),
          height: Number(product.height),
          length: Number(product.length),
          weight: Number(product.weight),
          insurance_value: Number(variant.price),
          quantity,
        };
      }),
    );
    return this.shippingProvider.quote({ zipCode, ...shipping, products });
  }
}
