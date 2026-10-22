import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import {
  ordersMetricSchema,
  periodSchema,
  type PeriodDTO,
} from '../../metrics.schema';
import { OrdersService } from './orders.service';
@ApiTags(API_TAGS.METRICS)
@Controller()
@Can(AdminPolicy, 'manage')
export class OrdersController {
  constructor(private readonly service: OrdersService) {}
  @Get('orders')
  @ApiOperation({ summary: 'Number of orders in a period' })
  @ApiOkResponse({ standardSchema: ordersMetricSchema })
  handle(@Query({ schema: periodSchema }) query: PeriodDTO) {
    return this.service.execute(query);
  }
}
