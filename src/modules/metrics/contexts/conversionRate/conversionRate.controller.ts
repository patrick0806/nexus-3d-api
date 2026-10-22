import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import {
  conversionRateSchema,
  periodSchema,
  type PeriodDTO,
} from '../../metrics.schema';
import { ConversionRateService } from './conversionRate.service';
@ApiTags(API_TAGS.METRICS)
@Controller()
@Can(AdminPolicy, 'manage')
export class ConversionRateController {
  constructor(private readonly service: ConversionRateService) {}
  @Get('conversion-rate')
  @ApiOperation({ summary: 'Order conversion rate in a period' })
  @ApiOkResponse({ standardSchema: conversionRateSchema })
  handle(@Query({ schema: periodSchema }) query: PeriodDTO) {
    return this.service.execute(query);
  }
}
