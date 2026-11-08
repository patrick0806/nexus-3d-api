import { Injectable } from '@nestjs/common';
import { UserRole, type User } from '@config/database/schema';
import { MfaService } from '@nestjs/authentication';
import { UsersRepository } from '@shared/repository';
import type { PaginatedResponse } from '@shared/dtos/pagination.dto';
import type { ListAdminsDto } from './list.schema';

export type AdminListItem = Omit<Partial<User>, 'password'> & {
  mfaEnabled: boolean;
};

@Injectable()
export class ListAdminsService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly mfaService: MfaService,
  ) {}

  async execute(
    filters: ListAdminsDto,
  ): Promise<PaginatedResponse<AdminListItem>> {
    const result = await this.usersRepository.list(
      { page: filters.page, pageSize: filters.pageSize },
      { name: filters.name, role: UserRole.ADMIN, isActive: filters.isActive },
    );

    const content = await Promise.all(
      result.content.map(async (admin) => ({
        ...admin,
        mfaEnabled: await this.mfaService.isEnrolled(admin.id!),
      })),
    );

    return { ...result, content };
  }
}
