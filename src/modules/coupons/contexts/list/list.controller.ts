import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { ListCouponsService } from './list.service';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';
import { PaginatedResponseSchema } from '@shared/dtos/pagination.dto';
import { couponSchema } from '@shared/dtos/coupon.dto';
import { listCouponsSchema, type ListCouponsDTO } from './list.schema';

@ApiTags(API_TAGS.COUPONS)
@Controller()
export class ListCouponsController {
  constructor(private readonly service: ListCouponsService) { }
  @Can(AdminPolicy, 'manage')
  @ApiOperation({ summary: 'List coupons' })
  @ApiOkResponse({ standardSchema: PaginatedResponseSchema(couponSchema) })
  @Get()
  handle(@Query({ schema: listCouponsSchema }) pagination: ListCouponsDTO) {
    return this.service.execute(pagination);
  }
}
