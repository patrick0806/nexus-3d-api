import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ThemeRepository } from '@shared/repository';
import { slugfy } from '@shared/utils';
import type { UpdateThemeDTO } from './update.schema';

@Injectable()
export class UpdateThemeService {
  constructor(private repository: ThemeRepository) {}
  async execute(id: string, data: UpdateThemeDTO) {
    const current = await this.repository.findById(id);
    if (!current) throw new NotFoundException(`Theme with id: ${id} not found`);
    const update: Record<string, unknown> = {};
    if (data.name) {
      const slug = slugfy(data.name);
      const duplicate = await this.repository.findBySlug(slug);
      if (duplicate && duplicate.id !== id)
        throw new ConflictException('Already exist a theme with this name');
      update.name = data.name;
      update.slug = slug;
    }
    if (data.isActive !== undefined) update.isActive = data.isActive;
    return this.repository.update(id, update);
  }
}
