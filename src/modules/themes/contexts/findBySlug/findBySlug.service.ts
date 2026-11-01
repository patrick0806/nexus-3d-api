import { UserRole } from '@config/database/schema';
import { AuthenticationContext } from '@nestjs/authentication';
import { Injectable, NotFoundException } from '@nestjs/common';
import { ThemeRepository } from '@shared/repository';
@Injectable()
export class FindThemeBySlugService {
  constructor(
    private repository: ThemeRepository,
    private authContext: AuthenticationContext,
  ) {}
  async execute(slug: string) {
    const theme = await this.repository.findBySlug(slug);
    if (
      !theme ||
      (this.authContext?.user?.role !== UserRole.ADMIN && !theme.isActive)
    )
      throw new NotFoundException(`Theme with slug: ${slug} not found`);
    return theme;
  }
}
