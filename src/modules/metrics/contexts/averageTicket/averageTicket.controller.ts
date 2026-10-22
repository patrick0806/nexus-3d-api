import { Controller, Get, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import {
  averageTicketSchema,
  periodSchema,
  type PeriodDTO,
} from '../../metrics.schema';
import { AverageTicketService } from './averageTicket.service';
@ApiTags(API_TAGS.METRICS)
@Controller()
@Can(AdminPolicy, 'manage')
export class AverageTicketController {
  constructor(private readonly service: AverageTicketService) {}
  @Get('average-ticket')
  @ApiOperation({ summary: 'Average ticket in a period' })
  @ApiOkResponse({ standardSchema: averageTicketSchema })
  handle(@Query({ schema: periodSchema }) query: PeriodDTO) {
    return this.service.execute(query);
  }
}
