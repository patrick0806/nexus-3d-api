import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import {
  failedPaymentRateSchema,
  periodSchema,
  type PeriodDTO,
} from '../../metrics.schema';
import { FailedPaymentRateService } from './failedPaymentRate.service';
@ApiTags(API_TAGS.METRICS)
@Controller()
@Can(AdminPolicy, 'manage')
export class FailedPaymentRateController {
  constructor(private readonly service: FailedPaymentRateService) {}
  @Get('failed-payment-rate')
  @ApiOperation({ summary: 'Failed payment rate in a period' })
  @ApiOkResponse({ standardSchema: failedPaymentRateSchema })
  handle(@Query({ schema: periodSchema }) query: PeriodDTO) {
    return this.service.execute(query);
  }
}
