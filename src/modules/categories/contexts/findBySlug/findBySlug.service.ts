import { UserRole, type Category } from "@config/database/schema";
import { AuthenticationContext } from "@nestjs/authentication";
import { Injectable, NotFoundException } from "@nestjs/common";
import { CategoryRepository } from "@shared/repository";

@Injectable()
export class FindBySlugService {
    constructor(
        private repository: CategoryRepository,
        private authContext: AuthenticationContext
    ) { }

    async execute(slug: string): Promise<Category> {
        const category = await this.repository.findBySlug(slug);
        if (!category) {
            throw new NotFoundException(`Category with slug: ${slug} not found`)
        }

        if (this.authContext?.user?.role != UserRole.ADMIN && !category.isActive) {
            throw new NotFoundException(`Category with slug: ${slug} not found`)
        }

        return category;
    }
}