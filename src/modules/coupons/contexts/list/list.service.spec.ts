import { describe, expect, it, vi } from 'vitest';
import { ListCouponsService } from './list.service';

it('delegates coupon listing to the repository', async () => {
  const result = {
    page: 1,
    pageSize: 10,
    totalElements: 1,
    totalPages: 1,
    content: [{ id: 'coupon-1' }],
  };
  const repository = { list: vi.fn().mockResolvedValue(result) };
  await expect(
    new ListCouponsService(repository as never).execute({
      page: 1,
      pageSize: 10,
    }),
  ).resolves.toBe(result);
  expect(repository.list).toHaveBeenCalledTimes(1);
  expect(repository.list).toHaveBeenCalledWith({ page: 1, pageSize: 10 });
});
