import { Module } from '@nestjs/common';
import { CategoryRepository } from '@shared/repository';
import { CreateCategoryService } from './contexts/create/create.service';
import { CreateCategoryController } from './contexts/create/create.controller';
import { UpdateCategoryController } from './contexts/update/update.controller';
import { UpdateCategoryService } from './contexts/update/update.service';
import { AdminPolicy } from '@shared/polices';
import { FindBySlugController } from './contexts/findBySlug/findBySlug.controller';
import { FindBySlugService } from './contexts/findBySlug/findBySlug.service';
import { ListController } from './contexts/list/list.controller';
import { ListService } from './contexts/list/list.service';
import { DeleteCategoryService } from './contexts/delete/delete.service';
import { DeleteCategoryController } from './contexts/delete/delete.controller';
import { GenerateCategoryImageUrlController } from './contexts/generateImageUrl/generate.controller';
import { GenerateCategoryImageUrlService } from './contexts/generateImageUrl/generate.service';
import { EnvProviderService, ImageProviderService } from '@shared/providers';

@Module({
  controllers: [
    CreateCategoryController,
    DeleteCategoryController,
    UpdateCategoryController,
    FindBySlugController,
    ListController,
    GenerateCategoryImageUrlController,
  ],
  providers: [
    AdminPolicy,
    CategoryRepository,
    CreateCategoryService,
    UpdateCategoryService,
    FindBySlugService,
    ListService,
    DeleteCategoryService,
    EnvProviderService,
    ImageProviderService,
    GenerateCategoryImageUrlService,
  ],
})
export class CategoryModule {}
