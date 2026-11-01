import { AuthenticationContext } from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { CategoryRepository } from '@shared/repository';
import type { ListRequestDTO } from './list.schema';
import type { PaginatedResponse } from '@shared/dtos/pagination.dto';
import { UserRole, type Category } from '@config/database/schema';
import type { AuthUser } from '@modules/auth/auth-types';

@Injectable()
export class ListService {
  constructor(
    private repository: CategoryRepository,
    private authContext: AuthenticationContext,
  ) {}

  async execute({
    page,
    pageSize,
    isActive,
    name,
  }: ListRequestDTO): Promise<PaginatedResponse<Category>> {
    if (this.authContext?.user?.role != UserRole.ADMIN) {
      isActive = true;
    }

    const result = await this.repository.list(
      { page, pageSize },
      { isActive, name },
    );

    return result;
  }
}
