import { Controller, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { ResetAdminMfaService } from './reset-mfa.service';

@ApiTags(API_TAGS.ADMINS)
@Controller()
export class ResetAdminMfaController {
  constructor(private readonly service: ResetAdminMfaService) {}

  @Post(':id/mfa/reset')
  @Can(AdminPolicy, 'manage')
  @ApiOperation({ summary: 'Reset an administrator MFA configuration' })
  handle(@Param('id') id: string) {
    return this.service.execute(id);
  }
}
