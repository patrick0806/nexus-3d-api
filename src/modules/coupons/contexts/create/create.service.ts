import { ConflictException, Injectable } from '@nestjs/common';
import { CouponRepository } from '@shared/repository';
import type { CreateCouponDTO } from '../../coupon.schema';

@Injectable()
export class CreateCouponService {
  constructor(private readonly repository: CouponRepository) {}

  async execute(data: CreateCouponDTO) {
    try {
      return await this.repository.create({
        code: data.code,
        discountType: data.discountType,
        discountValue: data.discountValue.toFixed(2),
        minimumSubtotal: data.minimumSubtotal.toFixed(2),
        maxUses: data.maxUses ?? null,
        startsAt: data.startsAt ? new Date(data.startsAt) : null,
        expiresAt: data.expiresAt ? new Date(data.expiresAt) : null,
        active: data.active,
      });
    } catch (error) {
      if ((error as { code?: string }).code === '23505')
        throw new ConflictException('Coupon code already exists');
      throw error;
    }
  }
}
