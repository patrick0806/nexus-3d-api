import { Injectable } from '@nestjs/common';
import { UsersRepository } from '@shared/repository';
import type { ListUserDTO } from './list.schema';
import type { PaginatedResponse } from '@shared/dtos/pagination.dto';
import { UserRole, type User } from '@config/database/schema';

@Injectable()
export class ListUsersService {
  constructor(private repository: UsersRepository) {}

  async execute({
    page,
    pageSize,
    isActive,
    name,
    role,
  }: ListUserDTO): Promise<PaginatedResponse<Partial<User>>> {
    const users = this.repository.list(
      { page, pageSize },
      { name, role, isActive },
    );
    return users;
  }
}
