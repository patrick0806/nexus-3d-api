import { Controller, Get } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { revenueSchema } from '../../metrics.schema';
import { RevenueService } from './revenue.service';

@ApiTags(API_TAGS.METRICS)
@Controller()
@Can(AdminPolicy, 'manage')
export class RevenueController {
  constructor(private readonly service: RevenueService) {}
  @Get('revenue')
  @ApiOperation({ summary: 'Revenue for the last 7 and 30 days' })
  @ApiOkResponse({ standardSchema: revenueSchema })
  handle() {
    return this.service.execute();
  }
}
