import { Injectable, NotFoundException } from "@nestjs/common";
import type { ProductDTO } from "@shared/dtos";
import { ProductRepository } from "@shared/repository";

@Injectable()
export class FindBySlugService {
    constructor(private repository: ProductRepository) { }

    async execute(slug: string): Promise<ProductDTO> {
        const product = await this.repository.findBySlug(slug);
        if (!product) {
            throw new NotFoundException(`Product with slug: ${slug} not found`)
        }

        return product;
    }
}