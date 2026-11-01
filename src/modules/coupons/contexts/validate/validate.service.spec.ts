import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ValidateCouponService } from './validate.service';

const coupon = {
  code: 'SAVE10',
  discountType: 'PERCENTAGE',
  discountValue: '10.00',
  minimumSubtotal: '50.00',
  startsAt: null,
  expiresAt: null,
  maxUses: 10,
  usedCount: 3,
};

describe('ValidateCouponService', () => {
  it('calculates a percentage discount and remaining uses', async () => {
    const repository = { findValid: vi.fn().mockResolvedValue(coupon) };
    await expect(
      new ValidateCouponService(repository as never).execute({
        code: 'SAVE10',
        subtotal: 100,
      }),
    ).resolves.toMatchObject({
      discountAmount: '10.00',
      subtotal: '100.00',
      subtotalAfterDiscount: '90.00',
      remainingUses: 7,
    });
    expect(repository.findValid).toHaveBeenCalledWith('SAVE10', '100.00');
  });

  it('caps a fixed discount at the subtotal and supports unlimited use', async () => {
    const repository = {
      findValid: vi
        .fn()
        .mockResolvedValue({
          ...coupon,
          discountType: 'FIXED',
          discountValue: '150.00',
          maxUses: null,
        }),
    };
    await expect(
      new ValidateCouponService(repository as never).execute({
        code: 'SAVE10',
        subtotal: 100,
      }),
    ).resolves.toMatchObject({
      discountAmount: '100.00',
      subtotalAfterDiscount: '0.00',
      remainingUses: null,
    });
  });

  it('rejects invalid coupons', async () => {
    const repository = { findValid: vi.fn().mockResolvedValue(undefined) };
    await expect(
      new ValidateCouponService(repository as never).execute({
        code: 'INVALID',
        subtotal: 100,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
