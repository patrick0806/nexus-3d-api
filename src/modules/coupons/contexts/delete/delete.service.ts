import { Injectable, NotFoundException } from '@nestjs/common';
import { CouponRepository } from '@shared/repository';

@Injectable()
export class DeleteCouponService {
  constructor(private readonly repository: CouponRepository) {}

  async execute(id: string) {
    const deleted = await this.repository.delete(id);
    if (!deleted) throw new NotFoundException('Coupon not found');
    return deleted;
  }
}
