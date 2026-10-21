import { Injectable } from '@nestjs/common';
import { CouponRepository } from '@shared/repository';

@Injectable()
export class ListCouponsService {
  constructor(private readonly repository: CouponRepository) {}
  execute() {
    return this.repository.list();
  }
}
