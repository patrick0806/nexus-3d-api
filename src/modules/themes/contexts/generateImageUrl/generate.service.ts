import { BadRequestException, Injectable } from '@nestjs/common';
import { EnviromentStage } from '@shared/interfaces';
import { EnvProviderService, ImageProviderService } from '@shared/providers';
import { ThemeRepository } from '@shared/repository';
import type { GenerateThemeImageUrlDTO } from './generate.schema';

@Injectable()
export class GenerateThemeImageUrlService {
  constructor(
    private repository: ThemeRepository,
    private imageProvider: ImageProviderService,
    private env: EnvProviderService,
  ) {}
  async execute(id: string, data: GenerateThemeImageUrlDTO) {
    const theme = await this.repository.findById(id);
    if (!theme) throw new BadRequestException('Theme not found');
    const folder =
      this.env.getEnv() === EnviromentStage.PRODUCTION ? 'PROD' : 'DEV';
    const extension =
      data.contentType.split('/')[1] === 'jpeg'
        ? 'jpg'
        : data.contentType.split('/')[1];
    const key = `${folder}/Tema/${theme.slug}.${extension}`;
    const url = await this.imageProvider.createUploadUrl({
      key,
      contentType: data.contentType,
    });
    await this.repository.update(id, { imageKey: key, imageUrl: url.fileUrl });
    return url;
  }
}
