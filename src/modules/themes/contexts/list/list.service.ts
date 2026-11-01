import { AuthenticationContext } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { UserRole } from '@config/database/schema';
import { ThemeRepository } from '@shared/repository';
import type { ListThemeDTO } from './list.schema';
@Injectable()
export class ListThemeService {
  constructor(
    private repository: ThemeRepository,
    private authContext: AuthenticationContext,
  ) {}
  execute({ page, pageSize, name, isActive }: ListThemeDTO) {
    return this.repository.list(
      { page, pageSize },
      {
        name,
        isActive:
          this.authContext?.user?.role === UserRole.ADMIN ? isActive : true,
      },
    );
  }
}
