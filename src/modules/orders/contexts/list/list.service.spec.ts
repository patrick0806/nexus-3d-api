import { describe, expect, it, vi } from 'vitest';
import { UserRole } from '@config/database/schema';
import { ListOrdersService } from './list.service';

describe('ListOrdersService', () => {
  it('scopes regular users and leaves admins unscoped', async () => {
    const repository = {
      list: vi
        .fn()
        .mockResolvedValue({
          page: 1,
          pageSize: 10,
          totalElements: 0,
          totalPages: 0,
          content: [],
        }),
    };
    const service = new ListOrdersService(repository as never);
    await service.execute({ id: 'user-id', role: UserRole.USER } as never, {
      page: 1,
      pageSize: 10,
    });
    expect(repository.list).toHaveBeenLastCalledWith(
      { page: 1, pageSize: 10 },
      { userId: 'user-id', status: undefined },
    );
    await service.execute({ id: 'admin-id', role: UserRole.ADMIN } as never, {
      page: 1,
      pageSize: 10,
    });
    expect(repository.list).toHaveBeenLastCalledWith(
      { page: 1, pageSize: 10 },
      { userId: undefined, status: undefined },
    );
  });
});
