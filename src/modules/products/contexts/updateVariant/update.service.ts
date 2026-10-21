import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductVariantRepository } from '@shared/repository';
import type { ProductVariation } from '@config/database/schema/product';
import type { UpdateProductVariantDTO } from './update.schema';

@Injectable()
export class UpdateProductVariantService {
  constructor(private variantRepository: ProductVariantRepository) {}

  async execute(
    productId: string,
    variantId: string,
    data: UpdateProductVariantDTO,
  ): Promise<ProductVariation> {
    const variant = await this.variantRepository.findById(variantId);
    if (!variant || variant.productId !== productId) {
      throw new NotFoundException(
        `Variant with id: ${variantId} not found for this product`,
      );
    }

    const { price, discount, ...variantData } = data;
    const updated = await this.variantRepository.update(variantId, {
      ...variantData,
      ...(price !== undefined ? { price: price.toFixed(2) } : {}),
      ...(discount !== undefined ? { discount: discount.toFixed(2) } : {}),
    });
    if (!updated) {
      throw new NotFoundException(`Variant with id: ${variantId} not found`);
    }
    return updated;
  }
}
