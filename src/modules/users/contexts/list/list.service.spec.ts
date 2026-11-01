import { describe, expect, it, vi } from 'vitest';
import { ListUsersService } from './list.service';

it('delegates user pagination and filters to the repository', async () => {
  const result = {
    page: 1,
    pageSize: 10,
    totalElements: 0,
    totalPages: 0,
    content: [],
  };
  const repository = { list: vi.fn().mockResolvedValue(result) };
  await expect(
    new ListUsersService(repository as never).execute({
      page: 1,
      pageSize: 10,
      isActive: true,
      name: 'Pat',
      role: 'USER',
    }),
  ).resolves.toBe(result);
  expect(repository.list).toHaveBeenCalledWith(
    { page: 1, pageSize: 10 },
    { name: 'Pat', role: 'USER', isActive: true },
  );
});
