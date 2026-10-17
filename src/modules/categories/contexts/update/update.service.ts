import { ConflictException, Injectable } from "@nestjs/common";
import { CategoryRepository } from "@shared/repository";
import type { UpdateCategoryDTO } from "./update.schema";
import type { CategoryDTO } from "@shared/dtos";
import { slugfy } from "@shared/utils";
import type { Category } from "@config/database/schema/categoiry";

@Injectable()
export class UpdateCategoryService {
    constructor(private repository: CategoryRepository) { }

    async execute(id: string, { name, isActive }: UpdateCategoryDTO): Promise<CategoryDTO> {
        const toUpdate: Partial<Category> = {}
        if (name) {
            const slug = slugfy(name)
            const alreadyExists = await this.repository.findBySlug(slug);
            if (alreadyExists && alreadyExists.id !== id) {
                throw new ConflictException('Already exist a category with this name')
            }
            toUpdate['name'] = name;
            toUpdate['slug'] = slug;
        }

        if (isActive != undefined) {
            toUpdate['isActive'] = isActive
        }

        const category = await this.repository.update(id, toUpdate)
        return category;
    }
}
