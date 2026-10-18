import { Controller, Param, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { CurrentUser } from '@nestjs/authentication';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@modules/auth/auth-types';
import { UserPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { CancelOrderService } from './cancel.service';
@ApiTags(API_TAGS.ORDERS)
@Controller()
export class CancelOrderController {
  constructor(private readonly service: CancelOrderService) {}
  @Post(':id/cancel')
  @Can(UserPolicy, 'manage')
  @ApiOperation({ summary: 'Cancel an order before payment' })
  handle(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.service.execute(user, id);
  }
}
