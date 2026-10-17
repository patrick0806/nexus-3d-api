import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { ProductRepository, ProductVariantRepository } from '@shared/repository';
import type { ProductVariantDTO } from '@shared/dtos/product.dto';
import { ProductStatus } from '@config/database/schema';
import type { dbRelations } from '@config/database/schema/relations';
import { slugfy } from '@shared/utils';
import type { CreateProductVariantDTO } from './create.schema';

@Injectable()
export class CreateProductVariantService {
    constructor(
        @InjectDrizzle()
        private db: NodePgDatabase<typeof dbRelations>,
        private productRepository: ProductRepository,
        private variantRepository: ProductVariantRepository,
    ) { }

    async execute(productId: string, data: CreateProductVariantDTO): Promise<ProductVariantDTO> {
        const product = await this.productRepository.findById(productId);
        if (!product) {
            throw new NotFoundException(`Product with id: ${productId} not found`);
        }

        const attributes = data.attributes ?? {};
        const variationNumber = product.variants.length + 1;
        const sku = await this.generateUniqueSku(product.sku, attributes, variationNumber);

        const variant = await this.db.transaction(async tx => this.variantRepository.create({
            productId: product.id,
            name: data.name ?? product.name,
            description: data.description ?? product.description,
            sku,
            price: data.price.toFixed(2),
            status: data.status ?? ProductStatus.ACTIVE,
            stock: data.stock,
            discount: data.discount,
            attributes,
        }, tx));

        return variant as unknown as ProductVariantDTO;
    }

    private async generateUniqueSku(
        productSku: string,
        attributes: Record<string, string>,
        variationNumber: number,
    ): Promise<string> {
        const attributeParts = Object.entries(attributes)
            .sort(([firstKey], [secondKey]) => firstKey.localeCompare(secondKey))
            .flatMap(([key, value]) => [key, value])
            .map(part => slugfy(part)
                .replace(/[^a-zA-Z0-9]+/g, '-')
                .replace(/^-|-$/g, '')
                .toUpperCase())
            .filter(Boolean);

        for (let attempt = 1; attempt <= 3; attempt++) {
            const suffix = attributeParts.length > 0
                ? `${attributeParts.join('-')}${attempt > 1 ? `-${attempt}` : ''}`
                : `${variationNumber + attempt - 1}`;
            const sku = `${productSku}-${suffix}`;

            const [productExists, variantExists] = await Promise.all([
                this.productRepository.findBySku(sku),
                this.variantRepository.findBySku(sku),
            ]);

            if (!productExists && !variantExists) {
                return sku;
            }
        }

        throw new ConflictException('Could not generate unique variant SKU after 3 attempts');
    }
}
