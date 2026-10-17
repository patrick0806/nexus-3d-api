import { Module } from "@nestjs/common";
import { AdminPolicy } from "@shared/polices";
import {
    CategoryRepository,
    ProductCategoryRepository,
    ProductImageRepository,
    ProductRepository,
    ProductVariantRepository
} from "@shared/repository";
import { FindBySlugController } from "./contexts/findBySlug/findBySlug.controller";
import { FindBySlugService } from "./contexts/findBySlug/findBySlug.service";
import { CreateProductController } from "./contexts/create/create.controller";
import { CreateProductService } from "./contexts/create/create.service";

@Module({
    controllers: [
        FindBySlugController,
        CreateProductController,
    ],
    providers: [
        AdminPolicy,
        CategoryRepository,
        ProductRepository,
        ProductVariantRepository,
        ProductImageRepository,
        ProductCategoryRepository,
        FindBySlugService,
        CreateProductService,
    ]
})
export class ProductModule { }