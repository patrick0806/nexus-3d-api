import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import {
  bestSellingProductSchema,
  periodSchema,
  type PeriodDTO,
} from '../../metrics.schema';
import { BestSellingProductService } from './bestSellingProduct.service';
@ApiTags(API_TAGS.METRICS)
@Controller()
@Can(AdminPolicy, 'manage')
export class BestSellingProductController {
  constructor(private readonly service: BestSellingProductService) {}
  @Get('best-selling-product')
  @ApiOperation({ summary: 'Best-selling product in a period' })
  @ApiOkResponse({ standardSchema: bestSellingProductSchema })
  handle(@Query({ schema: periodSchema }) query: PeriodDTO) {
    return this.service.execute(query);
  }
}
