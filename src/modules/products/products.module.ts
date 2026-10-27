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
import { UpdateProductController } from './contexts/update/update.controller';
import { UpdateProductService } from './contexts/update/update.service';
import { UpdateProductVariantController } from './contexts/updateVariant/update.controller';
import { UpdateProductVariantService } from './contexts/updateVariant/update.service';
import { DeleteProductController } from './contexts/delete/delete.controller';
import { DeleteProductService } from './contexts/delete/delete.service';
import { DeleteProductVariantController } from './contexts/deleteVariant/delete.controller';
import { DeleteProductVariantService } from './contexts/deleteVariant/delete.service';
import { CreateProductVariantController } from './contexts/createVariant/create.controller';
import { CreateProductVariantService } from './contexts/createVariant/create.service';
import { ListProductController } from './contexts/list/list.controller';
import { ListProductService } from './contexts/list/list.service';
import { EnvProviderService, ImageProviderService } from "@shared/providers";
import { CreateUploadUrlService } from "./contexts/createUploadUrl/createUplodUrl.service";
import { CreateUploadUrlController } from "./contexts/createUploadUrl/createUploadUrl.controller";
import { CreateProductImageController } from './contexts/createImage/create.controller';
import { CreateProductImageService } from './contexts/createImage/create.service';
import { DeleteProductImageController } from './contexts/deleteImage/delete.controller';
import { DeleteProductImageService } from './contexts/deleteImage/delete.service';
import { OrderProductImagesController } from './contexts/orderImages/order.controller';
import { OrderProductImagesService } from './contexts/orderImages/order.service';

@Module({
    controllers: [
        FindBySlugController,
        CreateProductController,
        UpdateProductController,
        UpdateProductVariantController,
        DeleteProductController,
        DeleteProductVariantController,
        CreateProductVariantController,
        ListProductController,
        CreateUploadUrlController,
        CreateProductImageController,
        DeleteProductImageController,
        OrderProductImagesController,
    ],
    providers: [
        AdminPolicy,
        CategoryRepository,
        ProductRepository,
        ProductVariantRepository,
        ProductImageRepository,
        ProductCategoryRepository,
        EnvProviderService,
        ImageProviderService,
        FindBySlugService,
        CreateProductService,
        UpdateProductService,
        UpdateProductVariantService,
        DeleteProductService,
        DeleteProductVariantService,
        CreateProductVariantService,
        ListProductService,
        CreateUploadUrlService,
        CreateProductImageService,
        DeleteProductImageService,
        OrderProductImagesService,
    ]
})
export class ProductModule { }
