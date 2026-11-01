import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CreateCouponService } from './create.service';

describe('CreateCouponService', () => {
  it('formats monetary fields and dates before creating a coupon', async () => {
    const repository = {
      create: vi.fn().mockResolvedValue({ id: 'coupon-1' }),
    };
    const service = new CreateCouponService(repository as never);
    await service.execute({
      code: 'SAVE10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minimumSubtotal: 50,
      maxUses: 20,
      startsAt: '2026-01-01T00:00:00.000Z',
      expiresAt: '2026-12-31T00:00:00.000Z',
      active: true,
    });
    expect(repository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        code: 'SAVE10',
        discountValue: '10.00',
        minimumSubtotal: '50.00',
        maxUses: 20,
        active: true,
        startsAt: expect.any(Date),
        expiresAt: expect.any(Date),
      }),
    );
  });

  it('maps duplicate database errors to ConflictException', async () => {
    const repository = { create: vi.fn().mockRejectedValue({ code: '23505' }) };
    const service = new CreateCouponService(repository as never);
    await expect(
      service.execute({
        code: 'SAVE10',
        discountType: 'PERCENTAGE',
        discountValue: 10,
        minimumSubtotal: 0,
        active: true,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('preserves unexpected repository errors', async () => {
    const error = new Error('database unavailable');
    const service = new CreateCouponService({
      create: vi.fn().mockRejectedValue(error),
    } as never);
    await expect(
      service.execute({
        code: 'SAVE10',
        discountType: 'PERCENTAGE',
        discountValue: 10,
        minimumSubtotal: 0,
        active: true,
      }),
    ).rejects.toBe(error);
  });
});
