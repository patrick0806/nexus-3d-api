import { Injectable, NotFoundException } from "@nestjs/common";
import { CategoryRepository } from "@shared/repository";

@Injectable()
export class DeleteCategoryService {
    constructor(private repository: CategoryRepository) { }

    async execute(id: string): Promise<void> {
        const exists = await this.repository.findById(id);
        if (!exists) {
            throw new NotFoundException(`Category with id: ${id} not found`)
        }

        //TODO: when create product add verify if a product uses the category

        await this.repository.delete(id);
    }
}