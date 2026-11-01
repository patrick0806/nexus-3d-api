import { Module } from '@nestjs/common';
import { AdminPolicy } from '@shared/polices';
import { ThemeRepository } from '@shared/repository';
import { EnvProviderService, ImageProviderService } from '@shared/providers';
import { CreateThemeController } from './contexts/create/create.controller';
import { CreateThemeService } from './contexts/create/create.service';
import { UpdateThemeController } from './contexts/update/update.controller';
import { UpdateThemeService } from './contexts/update/update.service';
import { DeleteThemeController } from './contexts/delete/delete.controller';
import { DeleteThemeService } from './contexts/delete/delete.service';
import { FindThemeBySlugController } from './contexts/findBySlug/findBySlug.controller';
import { FindThemeBySlugService } from './contexts/findBySlug/findBySlug.service';
import { ListThemeController } from './contexts/list/list.controller';
import { ListThemeService } from './contexts/list/list.service';
import { GenerateThemeImageUrlController } from './contexts/generateImageUrl/generate.controller';
import { GenerateThemeImageUrlService } from './contexts/generateImageUrl/generate.service';
@Module({
  controllers: [
    CreateThemeController,
    UpdateThemeController,
    DeleteThemeController,
    FindThemeBySlugController,
    ListThemeController,
    GenerateThemeImageUrlController,
  ],
  providers: [
    AdminPolicy,
    ThemeRepository,
    EnvProviderService,
    ImageProviderService,
    CreateThemeService,
    UpdateThemeService,
    DeleteThemeService,
    FindThemeBySlugService,
    ListThemeService,
    GenerateThemeImageUrlService,
  ],
})
export class ThemeModule {}
