import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { ListCouponsService } from './list.service';
import { ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';

@ApiTags(API_TAGS.COUPONS)
@Controller()
export class ListCouponsController {
  constructor(private readonly service: ListCouponsService) { }
  @Can(AdminPolicy, 'manage')
  @Get()
  handle() {
    return this.service.execute();
  }
}
