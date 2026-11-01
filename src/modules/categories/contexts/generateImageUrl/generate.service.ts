import { BadRequestException, Injectable } from '@nestjs/common';
import { EnviromentStage } from '@shared/interfaces';
import { EnvProviderService, ImageProviderService } from '@shared/providers';
import { CategoryRepository } from '@shared/repository';
import type { GenerateCategoryImageUrlDTO } from './generate.schema';
@Injectable()
export class GenerateCategoryImageUrlService {
  constructor(
    private repository: CategoryRepository,
    private imageProvider: ImageProviderService,
    private env: EnvProviderService,
  ) {}
  async execute(id: string, data: GenerateCategoryImageUrlDTO) {
    const category = await this.repository.findById(id);
    if (!category) throw new BadRequestException('Category not found');
    const folder =
      this.env.getEnv() === EnviromentStage.PRODUCTION ? 'PROD' : 'DEV';
    const extension =
      data.contentType.split('/')[1] === 'jpeg'
        ? 'jpg'
        : data.contentType.split('/')[1];
    const key = `${folder}/Categoria/${category.slug}.${extension}`;
    const url = await this.imageProvider.createUploadUrl({
      key,
      contentType: data.contentType,
    });
    await this.repository.update(id, { imageKey: key, imageUrl: url.fileUrl });
    return url;
  }
}
