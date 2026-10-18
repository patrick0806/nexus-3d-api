import { Body, Controller, Param, Patch } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { orderSchema } from '@shared/dtos/order.dto';
import { UpdateOrderStatusService } from './updateStatus.service';
import {
  updateOrderStatusSchema,
  type UpdateOrderStatusDTO,
} from './updateStatus.schema';
@ApiTags(API_TAGS.ORDERS)
@Controller()
export class UpdateOrderStatusController {
  constructor(private readonly service: UpdateOrderStatusService) {}
  @Patch(':id/status')
  @Can(AdminPolicy, 'manage')
  @ApiOperation({ summary: 'Update order status as an admin' })
  @ApiOkResponse({ standardSchema: orderSchema })
  handle(
    @Param('id') id: string,
    @Body({ schema: updateOrderStatusSchema }) data: UpdateOrderStatusDTO,
  ) {
    return this.service.execute(id, data);
  }
}
