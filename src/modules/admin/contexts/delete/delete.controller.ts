import { Controller, Delete, Param } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import type { AuthUser } from '@modules/auth/auth-types';
import { API_TAGS } from '@shared/constants';
import { DeleteAdminService } from './delete.service';

@ApiTags(API_TAGS.ADMINS)
@Controller()
export class DeleteAdminController {
  constructor(private readonly service: DeleteAdminService) {}

  @Delete(':id')
  @Can(AdminPolicy, 'manage')
  @ApiOperation({ summary: 'Delete an administrator' })
  handle(@Param('id') id: string, @CurrentUser() actor: AuthUser) {
    return this.service.execute(id, actor.id);
  }
}
