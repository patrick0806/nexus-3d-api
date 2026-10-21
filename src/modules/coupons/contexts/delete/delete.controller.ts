import { Controller, Delete, Param } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { DeleteCouponService } from './delete.service';
import { API_TAGS } from '@shared/constants';
import { ApiTags } from '@nestjs/swagger';

@ApiTags(API_TAGS.COUPONS)
@Controller()
export class DeleteCouponController {
  constructor(private readonly service: DeleteCouponService) { }
  @Can(AdminPolicy, 'manage')
  @Delete(':id')
  handle(@Param('id') id: string) {
    return this.service.execute(id);
  }
}
