import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import {
  couponsUsedSchema,
  periodSchema,
  type PeriodDTO,
} from '../../metrics.schema';
import { CouponsUsedService } from './couponsUsed.service';
@ApiTags(API_TAGS.METRICS)
@Controller()
@Can(AdminPolicy, 'manage')
export class CouponsUsedController {
  constructor(private readonly service: CouponsUsedService) {}
  @Get('coupons-used')
  @ApiOperation({ summary: 'Coupons used in a period' })
  @ApiOkResponse({ standardSchema: couponsUsedSchema })
  handle(@Query({ schema: periodSchema }) query: PeriodDTO) {
    return this.service.execute(query);
  }
}
