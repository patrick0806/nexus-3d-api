import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { CategoryRepository } from "@shared/repository";

@Injectable()
export class DeleteCategoryService {
    constructor(private repository: CategoryRepository) { }

    async execute(id: string): Promise<void> {
        const exists = await this.repository.findById(id);
        if (!exists) {
            throw new NotFoundException(`Category with id: ${id} not found`)
        }

        if (await this.repository.countProducts(id) > 0) {
            throw new ConflictException('Category cannot be deleted while it is associated with products');
        }

        await this.repository.delete(id);
    }
}
