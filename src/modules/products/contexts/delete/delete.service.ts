import { Injectable, NotFoundException } from '@nestjs/common';
import { ProductRepository } from '@shared/repository';

@Injectable()
export class DeleteProductService {
    constructor(
        private productRepository: ProductRepository,
    ) { }

    async execute(productId: string): Promise<void> {
        const product = await this.productRepository.findById(productId);
        if (!product) {
            throw new NotFoundException(`Product with id: ${productId} not found`);
        }

        await this.productRepository.delete(productId);
    }
}
