import { Injectable } from '@nestjs/common';
import { CouponRepository } from '@shared/repository';
import type { PaginatedResponse } from '@shared/dtos/pagination.dto';
import type { Coupon } from '@config/database/schema/order';
import type { ListCouponsDTO } from './list.schema';

@Injectable()
export class ListCouponsService {
  constructor(private readonly repository: CouponRepository) {}
  execute(pagination: ListCouponsDTO): Promise<PaginatedResponse<Coupon>> {
    return this.repository.list(pagination);
  }
}
