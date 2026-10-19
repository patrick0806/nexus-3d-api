import { Controller, Get, Param } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@modules/auth/auth-types';
import { API_TAGS } from '@shared/constants';
import { orderSchema } from '@shared/dtos/order.dto';
import { FindOrderByIdService } from './findById.service';
import { Can } from '@nestjs/authorization';
import { UserPolicy } from '@shared/polices';
@ApiTags(API_TAGS.ORDERS)
@Controller()
export class FindOrderByIdController {
  constructor(private readonly service: FindOrderByIdService) { }
  @Get(':orderNumber')
  @Can.Anyone()
  @ApiOperation({ summary: 'Find an owned order or any order as an admin' })
  @ApiOkResponse({ standardSchema: orderSchema })
  handle(
    @CurrentUser() user: AuthUser,
    @Param('orderNumber') orderNumber: string,
  ) {
    return this.service.execute(user, orderNumber);
  }
}
