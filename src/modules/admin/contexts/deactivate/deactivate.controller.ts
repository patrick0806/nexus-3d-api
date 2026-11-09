import { Controller, Param, Patch } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import type { AuthUser } from '@modules/auth/auth-types';
import { API_TAGS } from '@shared/constants';
import { DeactivateAdminService } from './deactivate.service';

@ApiTags(API_TAGS.ADMINS)
@Controller()
export class DeactivateAdminController {
  constructor(private readonly service: DeactivateAdminService) {}

  @Patch(':id/deactivate')
  @Can(AdminPolicy, 'manage')
  @ApiOperation({ summary: 'Deactivate an administrator' })
  handle(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.service.execute(id, actor.id);
  }
}
