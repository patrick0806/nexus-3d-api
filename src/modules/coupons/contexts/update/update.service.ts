import { Injectable, NotFoundException } from '@nestjs/common';
import { CouponRepository } from '@shared/repository';
import type { UpdateCouponDTO } from '../../coupon.schema';

@Injectable()
export class UpdateCouponService {
  constructor(private readonly repository: CouponRepository) {}

  async execute(id: string, data: UpdateCouponDTO) {
    const updated = await this.repository.update(id, {
      ...(data.code !== undefined ? { code: data.code } : {}),
      ...(data.discountType !== undefined
        ? { discountType: data.discountType }
        : {}),
      ...(data.active !== undefined ? { active: data.active } : {}),
      ...(data.maxUses !== undefined ? { maxUses: data.maxUses ?? null } : {}),
      ...(data.discountValue !== undefined
        ? { discountValue: data.discountValue.toFixed(2) }
        : {}),
      ...(data.minimumSubtotal !== undefined
        ? { minimumSubtotal: data.minimumSubtotal.toFixed(2) }
        : {}),
      ...(data.startsAt !== undefined
        ? { startsAt: data.startsAt ? new Date(data.startsAt) : null }
        : {}),
      ...(data.expiresAt !== undefined
        ? { expiresAt: data.expiresAt ? new Date(data.expiresAt) : null }
        : {}),
    });
    if (!updated) throw new NotFoundException('Coupon not found');
    return updated;
  }
}
