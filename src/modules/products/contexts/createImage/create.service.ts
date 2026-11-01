import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { dbRelations } from '@config/database/schema/relations';
import type { ProductImageDTO } from '@shared/dtos/product.dto';
import { ProductImageRepository, ProductRepository } from '@shared/repository';
import type { CreateProductImageDTO } from './create.schema';

@Injectable()
export class CreateProductImageService {
  constructor(
    @InjectDrizzle()
    private db: NodePgDatabase<typeof dbRelations>,
    private productRepository: ProductRepository,
    private imageRepository: ProductImageRepository,
  ) {}

  async execute(
    productId: string,
    data: CreateProductImageDTO,
  ): Promise<ProductImageDTO> {
    const product = await this.productRepository.findById(productId);
    if (!product) {
      throw new NotFoundException(`Product with id: ${productId} not found`);
    }

    if (
      data.variantId &&
      !product.variants.some((variant) => variant.id === data.variantId)
    ) {
      throw new NotFoundException(
        `Variant with id: ${data.variantId} not found for this product`,
      );
    }

    if (await this.imageRepository.findByKey(data.key)) {
      throw new ConflictException(`Image with key ${data.key} already exists`);
    }

    const image = await this.db.transaction((tx) =>
      this.imageRepository.create(
        {
          productId,
          variantId: data.variantId,
          url: data.url,
          key: data.key,
          altText: data.altText ?? null,
          position: data.position,
        },
        tx,
      ),
    );

    return image as unknown as ProductImageDTO;
  }
}
