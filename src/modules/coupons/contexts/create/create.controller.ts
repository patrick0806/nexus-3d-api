import { Body, Controller, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { couponSchema, type CreateCouponDTO } from '../../coupon.schema';
import { CreateCouponService } from './create.service';
import { ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';

@ApiTags(API_TAGS.COUPONS)
@Controller()
export class CreateCouponController {
  constructor(private readonly service: CreateCouponService) { }
  @Can(AdminPolicy, 'manage')
  @Post()
  handle(@Body({ schema: couponSchema }) data: CreateCouponDTO) {
    return this.service.execute(data);
  }
}
