import { Controller, Param, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';
import { AdminPolicy } from '@shared/polices';
import { ShippingService } from './shipment.service';

@ApiTags(API_TAGS.SHIPPING)
@Controller()
@Can(AdminPolicy, 'manage')
export class ShippingController {
  constructor(private readonly service: ShippingService) {}

  @Post(':orderNumber/cart')
  @ApiOperation({ summary: 'Create the Melhor Envio shipment in the cart' })
  createCart(@Param('orderNumber') orderNumber: string) {
    return this.service.createCart(orderNumber);
  }

  @Post(':orderNumber/sync')
  @ApiOperation({ summary: 'Synchronize the Melhor Envio shipment status' })
  sync(@Param('orderNumber') orderNumber: string) {
    return this.service.sync(orderNumber);
  }
}
