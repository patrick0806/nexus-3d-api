import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import {
  pendingPaymentsSchema,
  periodSchema,
  type PeriodDTO,
} from '../../metrics.schema';
import { PendingPaymentsService } from './pendingPayments.service';
@ApiTags(API_TAGS.METRICS)
@Controller()
@Can(AdminPolicy, 'manage')
export class PendingPaymentsController {
  constructor(private readonly service: PendingPaymentsService) {}
  @Get('pending-payments')
  @ApiOperation({ summary: 'Orders awaiting payment in a period' })
  @ApiOkResponse({ standardSchema: pendingPaymentsSchema })
  handle(@Query({ schema: periodSchema }) query: PeriodDTO) {
    return this.service.execute(query);
  }
}
