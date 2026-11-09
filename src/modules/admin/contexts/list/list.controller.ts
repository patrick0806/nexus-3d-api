import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { ListAdminsService } from './list.service';
import { listAdminsSchema, type ListAdminsDto } from './list.schema';

@ApiTags(API_TAGS.ADMINS)
@Controller()
export class ListAdminsController {
  constructor(private readonly service: ListAdminsService) {}

  @Get()
  @Can(AdminPolicy, 'manage')
  @ApiOperation({ summary: 'List administrators' })
  handle(@Query({ schema: listAdminsSchema }) filters: ListAdminsDto) {
    return this.service.execute(filters);
  }
}
