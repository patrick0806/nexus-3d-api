import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { dbRelations } from '@config/database/schema/relations';
import { ImageProviderService } from '@shared/providers';
import { ProductImageRepository, ProductRepository } from '@shared/repository';

@Injectable()
export class DeleteProductService {
    constructor(
        @InjectDrizzle()
        private db: NodePgDatabase<typeof dbRelations>,
        private productRepository: ProductRepository,
        private imageRepository: ProductImageRepository,
        private imageProvider: ImageProviderService,
    ) { }

    async execute(productId: string): Promise<void> {
        const product = await this.productRepository.findById(productId);
        if (!product) {
            throw new NotFoundException(`Product with id: ${productId} not found`);
        }

        const images = await this.imageRepository.findAllByProductId(productId);
        await Promise.all(images.filter(image => image.key).map(image => this.imageProvider.deleteObject(image.key!)));

        await this.db.transaction(tx => this.productRepository.delete(productId, tx));
    }
}
