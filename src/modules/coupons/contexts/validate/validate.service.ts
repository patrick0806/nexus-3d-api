import { BadRequestException, Injectable } from '@nestjs/common';
import { CouponRepository } from '@shared/repository';
import type { ValidateCouponDTO } from './validate.schema';

@Injectable()
export class ValidateCouponService {
  constructor(private readonly repository: CouponRepository) {}

  async execute(data: ValidateCouponDTO) {
    const subtotal = data.subtotal.toFixed(2);
    const coupon = await this.repository.findValid(data.code, subtotal);
    if (!coupon)
      throw new BadRequestException(
        'Coupon is invalid, expired, inactive, or unavailable',
      );

    const discountAmount =
      coupon.discountType === 'FIXED'
        ? Math.min(data.subtotal, Number(coupon.discountValue))
        : Math.min(
            data.subtotal,
            (data.subtotal * Number(coupon.discountValue)) / 100,
          );

    return {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      discountAmount: discountAmount.toFixed(2),
      subtotal: subtotal,
      subtotalAfterDiscount: (data.subtotal - discountAmount).toFixed(2),
      minimumSubtotal: coupon.minimumSubtotal,
      startsAt: coupon.startsAt,
      expiresAt: coupon.expiresAt,
      maxUses: coupon.maxUses,
      usedCount: coupon.usedCount,
      remainingUses:
        coupon.maxUses === null
          ? null
          : Math.max(0, coupon.maxUses - coupon.usedCount),
    };
  }
}
