import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UpdateCouponService } from './update.service';

describe('UpdateCouponService', () => {
  it('updates only provided fields with normalized values', async () => {
    const repository = {
      update: vi.fn().mockResolvedValue({ id: 'coupon-1' }),
    };
    await new UpdateCouponService(repository as never).execute('coupon-1', {
      discountValue: 15.5,
      minimumSubtotal: 20,
      active: false,
      startsAt: null,
      expiresAt: '2026-12-31T00:00:00.000Z',
    });
    expect(repository.update).toHaveBeenCalledWith(
      'coupon-1',
      expect.objectContaining({
        discountValue: '15.50',
        minimumSubtotal: '20.00',
        active: false,
        startsAt: null,
        expiresAt: expect.any(Date),
      }),
    );
  });

  it('rejects a missing coupon', async () => {
    const repository = { update: vi.fn().mockResolvedValue(undefined) };
    await expect(
      new UpdateCouponService(repository as never).execute('missing', {}),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('handles null and zero-valued optional fields explicitly', async () => {
    const repository = {
      update: vi.fn().mockResolvedValue({ id: 'coupon-1' }),
    };
    await new UpdateCouponService(repository as never).execute('coupon-1', {
      code: 'SAVE20',
      discountType: 'FIXED',
      active: true,
      maxUses: null,
      discountValue: 5,
      minimumSubtotal: 0,
      startsAt: '2026-01-01T00:00:00.000Z',
      expiresAt: null,
    });
    expect(repository.update).toHaveBeenCalledWith(
      'coupon-1',
      expect.objectContaining({
        code: 'SAVE20',
        discountType: 'FIXED',
        active: true,
        maxUses: null,
        discountValue: '5.00',
        minimumSubtotal: '0.00',
        startsAt: expect.any(Date),
        expiresAt: null,
      }),
    );
  });
});
