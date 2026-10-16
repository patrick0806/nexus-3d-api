import { ConflictException, Injectable } from "@nestjs/common";
import { CategoryRepository } from "@shared/repository";
import type { CreateCategoryDTO } from "./create.schema";
import type { CategoryDTO } from "@shared/dtos";
import { slugfy } from "@shared/utils";

@Injectable()
export class CreateCategoryService {
    constructor(private repository: CategoryRepository) { }

    async execute({ name, isActive }: CreateCategoryDTO): Promise<CategoryDTO> {
        const slug = slugfy(name)
        const alreadyExists = await this.repository.findBySlug(slug);
        if (alreadyExists) {
            throw new ConflictException('Already exist a category with this name')
        }

        const category = await this.repository.create({ name, slug, isActive })
        return category;
    }
}