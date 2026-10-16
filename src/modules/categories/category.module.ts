import { Module } from "@nestjs/common";
import { CategoryRepository } from "@shared/repository";
import { CreateCategoryService } from "./contexts/create/create.service";
import { CreateCategoryController } from "./contexts/create/create.controller";
import { UpdateCategoryController } from "./contexts/update/update.controller";
import { UpdateCategoryService } from "./contexts/update/update.service";
import { AdminPolicy } from "@shared/polices";

@Module({
    controllers: [
        CreateCategoryController,
        UpdateCategoryController,
    ],
    providers: [
        AdminPolicy,
        CategoryRepository,
        CreateCategoryService,
        UpdateCategoryService,
    ]
})
export class CategoryModule { }