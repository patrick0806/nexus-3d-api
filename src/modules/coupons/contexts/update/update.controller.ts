import { Body, Controller, Param, Patch } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { updateCouponSchema, type UpdateCouponDTO } from '../../coupon.schema';
import { UpdateCouponService } from './update.service';
import { ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';

@ApiTags(API_TAGS.COUPONS)
@Controller()
export class UpdateCouponController {
  constructor(private readonly service: UpdateCouponService) { }
  @Can(AdminPolicy, 'manage')
  @Patch(':id')
  handle(
    @Param('id') id: string,
    @Body({ schema: updateCouponSchema }) data: UpdateCouponDTO,
  ) {
    return this.service.execute(id, data);
  }
}
