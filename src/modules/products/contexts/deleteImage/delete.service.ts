import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { dbRelations } from '@config/database/schema/relations';
import { ImageProviderService } from '@shared/providers';
import { ProductImageRepository } from '@shared/repository';

@Injectable()
export class DeleteProductImageService {
    constructor(
        @InjectDrizzle()
        private db: NodePgDatabase<typeof dbRelations>,
        private imageRepository: ProductImageRepository,
        private imageProvider: ImageProviderService,
    ) { }

    async execute(productId: string, imageId: string): Promise<void> {
        const image = await this.imageRepository.findById(imageId);
        if (!image || image.productId !== productId) {
            throw new NotFoundException(`Image with id: ${imageId} not found for this product`);
        }

        if (image.key) {
            await this.imageProvider.deleteObject(image.key);
        }

        await this.db.transaction(tx => this.imageRepository.delete(productId, imageId, tx));
    }
}
