import { describe, expect, it, vi } from 'vitest';
import { ListCouponsService } from './list.service';

it('delegates coupon listing to the repository', async () => {
  const coupons = [{ id: 'coupon-1' }];
  const repository = { list: vi.fn().mockResolvedValue(coupons) };
  await expect(new ListCouponsService(repository as never).execute()).resolves.toBe(coupons);
  expect(repository.list).toHaveBeenCalledTimes(1);
});
