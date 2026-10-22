import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import {
  periodSchema,
  topCategoryRevenueSchema,
  type PeriodDTO,
} from '../../metrics.schema';
import { TopCategoryRevenueService } from './topCategoryRevenue.service';
@ApiTags(API_TAGS.METRICS)
@Controller()
@Can(AdminPolicy, 'manage')
export class TopCategoryRevenueController {
  constructor(private readonly service: TopCategoryRevenueService) {}
  @Get('top-category-revenue')
  @ApiOperation({ summary: 'Category with highest revenue in a period' })
  @ApiOkResponse({ standardSchema: topCategoryRevenueSchema })
  handle(@Query({ schema: periodSchema }) query: PeriodDTO) {
    return this.service.execute(query);
  }
}
