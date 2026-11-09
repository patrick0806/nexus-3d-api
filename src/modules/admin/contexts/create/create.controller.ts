import { Body, Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { CreateAdminService } from './create.service';
import { createAdminSchema, type CreateAdminDto } from './create.schema';

@ApiTags(API_TAGS.ADMINS)
@Controller()
export class CreateAdminController {
  constructor(private readonly service: CreateAdminService) {}

  @Post()
  @Can(AdminPolicy, 'manage')
  @ApiOperation({ summary: 'Invite a new administrator' })
  handle(@Body({ schema: createAdminSchema }) body: CreateAdminDto) {
    return this.service.execute(body);
  }
}
