import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { dbRelations } from '@config/database/schema/relations';
import { ImageProviderService } from '@shared/providers';
import { ProductImageRepository, ProductVariantRepository } from '@shared/repository';

@Injectable()
export class DeleteProductVariantService {
    constructor(
        @InjectDrizzle()
        private db: NodePgDatabase<typeof dbRelations>,
        private variantRepository: ProductVariantRepository,
        private imageRepository: ProductImageRepository,
        private imageProvider: ImageProviderService,
    ) { }

    async execute(productId: string, variantId: string): Promise<void> {
        const variant = await this.variantRepository.findById(variantId);
        if (!variant || variant.productId !== productId) {
            throw new NotFoundException(`Variant with id: ${variantId} not found for this product`);
        }

        const images = await this.imageRepository.findAllByVariantId(variantId);
        await Promise.all(images.filter(image => image.key).map(image => this.imageProvider.deleteObject(image.key!)));

        await this.db.transaction(async (tx) => {
            await this.imageRepository.deleteAllVariant(variantId, tx);
            await this.variantRepository.delete(variantId, tx);
        });
    }
}
