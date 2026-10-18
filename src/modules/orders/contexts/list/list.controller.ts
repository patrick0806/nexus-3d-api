import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';
import { PaginatedResponseSchema } from '@shared/dtos/pagination.dto';
import type { AuthUser } from '@modules/auth/auth-types';
import { listOrderSchema, type ListOrderDTO } from './list.schema';
import { ListOrdersService } from './list.service';
import { orderSchema } from '@shared/dtos/order.dto';
import { Can } from '@nestjs/authorization';
import { UserPolicy } from '@shared/polices';
@ApiTags(API_TAGS.ORDERS)
@Controller()
export class ListOrdersController {
  constructor(private readonly service: ListOrdersService) {}
  @Get()
  @Can(UserPolicy, 'manage')
  @ApiOperation({
    summary:
      'List orders for the authenticated user or all orders for an admin',
  })
  @ApiOkResponse({ standardSchema: PaginatedResponseSchema(orderSchema) })
  handle(
    @CurrentUser() user: AuthUser,
    @Query({ schema: listOrderSchema }) filters: ListOrderDTO,
  ) {
    return this.service.execute(user, filters);
  }
}
