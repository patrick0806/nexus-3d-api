import { Body, Controller, Param, Patch } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AdminPolicy } from '@shared/polices';
import { API_TAGS } from '@shared/constants';
import { orderSchema } from '@shared/dtos/order.dto';
import { UpdateOrderAddressService } from './updateAddress.service';
import {
  updateOrderAddressSchema,
  type UpdateOrderAddressDTO,
} from './updateAddress.schema';

@ApiTags(API_TAGS.ORDERS)
@Controller()
export class UpdateOrderAddressController {
  constructor(private readonly service: UpdateOrderAddressService) {}

  @Patch(':id/address')
  @Can(AdminPolicy, 'manage')
  @ApiOperation({ summary: 'Update an order shipping address as an admin' })
  @ApiOkResponse({ standardSchema: orderSchema })
  handle(
    @Param('id') id: string,
    @Body({ schema: updateOrderAddressSchema }) data: UpdateOrderAddressDTO,
  ) {
    return this.service.execute(id, data);
  }
}
