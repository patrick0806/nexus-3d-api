import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { dbRelations } from '@config/database/schema/relations';
import type { ProductImageDTO } from '@shared/dtos/product.dto';
import { ProductImageRepository, ProductRepository } from '@shared/repository';
import type { OrderProductImagesDTO } from './order.schema';

@Injectable()
export class OrderProductImagesService {
    constructor(
        @InjectDrizzle()
        private db: NodePgDatabase<typeof dbRelations>,
        private productRepository: ProductRepository,
        private imageRepository: ProductImageRepository,
    ) { }

    async execute(productId: string, data: OrderProductImagesDTO): Promise<ProductImageDTO[]> {
        const product = await this.productRepository.findById(productId);
        if (!product) {
            throw new NotFoundException(`Product with id: ${productId} not found`);
        }

        if (data.variantId && !product.variants.some(variant => variant.id === data.variantId)) {
            throw new NotFoundException(`Variant with id: ${data.variantId} not found for this product`);
        }

        const images = await this.imageRepository.findAllByProductId(productId);
        const scopedImages = images.filter(image =>
            data.variantId ? image.variantId === data.variantId : image.variantId === null,
        );
        const scopedImageIds = new Set(scopedImages.map(image => image.id));
        const invalidImage = data.images.find(image => !scopedImageIds.has(image.id));

        if (invalidImage) {
            throw new NotFoundException(`Image with id: ${invalidImage.id} not found for this product scope`);
        }

        const updated = await this.db.transaction(tx =>
            this.imageRepository.updatePositions(data.images, tx),
        );

        return updated as unknown as ProductImageDTO[];
    }
}
