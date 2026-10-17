import { Injectable, NotFoundException } from "@nestjs/common";
import { AuthenticationContext } from "@nestjs/authentication";
import { UserRole } from "@config/database/schema";
import type { ProductDTO } from "@shared/dtos";
import { ProductRepository } from "@shared/repository";

@Injectable()
export class FindBySlugService {
    constructor(
        private repository: ProductRepository,
        private authContext: AuthenticationContext,
    ) { }

    async execute(slug: string): Promise<ProductDTO> {
        const product = await this.repository.findBySlug(slug);
        if (!product) {
            throw new NotFoundException(`Product with slug: ${slug} not found`)
        }

        if (product.status !== 'ACTIVE' && this.authContext?.user?.role !== UserRole.ADMIN) {
            throw new NotFoundException(`Product with slug: ${slug} not found`);
        }

        return product;
    }
}
