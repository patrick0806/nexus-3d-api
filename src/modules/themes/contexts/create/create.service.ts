import { ConflictException, Injectable } from '@nestjs/common';
import { ThemeRepository } from '@shared/repository';
import { slugfy } from '@shared/utils';
import type { CreateThemeDTO } from './create.schema';

@Injectable()
export class CreateThemeService {
  constructor(private repository: ThemeRepository) {}
  async execute(data: CreateThemeDTO) {
    const slug = slugfy(data.name);
    if (await this.repository.findBySlug(slug))
      throw new ConflictException('Already exist a theme with this name');
    return this.repository.create({
      name: data.name,
      slug,
      isActive: data.isActive,
      imageUrl: null,
      imageKey: null,
    });
  }
}
