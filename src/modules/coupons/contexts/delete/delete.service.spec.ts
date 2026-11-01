import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DeleteCouponService } from './delete.service';

describe('DeleteCouponService', () => {
  it('returns the deleted coupon', async () => {
    const deleted = { id: 'coupon-1' };
    const repository = { delete: vi.fn().mockResolvedValue(deleted) };
    await expect(
      new DeleteCouponService(repository as never).execute('coupon-1'),
    ).resolves.toBe(deleted);
  });

  it('rejects a missing coupon', async () => {
    const repository = { delete: vi.fn().mockResolvedValue(undefined) };
    await expect(
      new DeleteCouponService(repository as never).execute('missing'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
