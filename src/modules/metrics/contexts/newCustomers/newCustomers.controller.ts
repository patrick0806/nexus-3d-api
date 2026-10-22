import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import {
  newCustomersSchema,
  periodSchema,
  type PeriodDTO,
} from '../../metrics.schema';
import { NewCustomersService } from './newCustomers.service';
@ApiTags(API_TAGS.METRICS)
@Controller()
@Can(AdminPolicy, 'manage')
export class NewCustomersController {
  constructor(private readonly service: NewCustomersService) {}
  @Get('new-customers')
  @ApiOperation({ summary: 'New customers in a period' })
  @ApiOkResponse({ standardSchema: newCustomersSchema })
  handle(@Query({ schema: periodSchema }) query: PeriodDTO) {
    return this.service.execute(query);
  }
}
