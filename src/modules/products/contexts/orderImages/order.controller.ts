import { Body, Controller, Param, Patch } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { AdminPolicy } from '@shared/polices';
import { productImageSchema } from '@shared/dtos/product.dto';
import { OrderProductImagesService } from './order.service';
import { orderProductImagesSchema, type OrderProductImagesDTO } from './order.schema';

@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class OrderProductImagesController {
    constructor(private service: OrderProductImagesService) { }

    @ApiOperation({ summary: 'Order product images' })
    @ApiResponse({ status: 200, standardSchema: productImageSchema.array() })
    @Can(AdminPolicy, 'manage')
    @Patch(':productId/images/order')
    handle(
        @Param('productId') productId: string,
        @Body({ schema: orderProductImagesSchema }) data: OrderProductImagesDTO,
    ) {
        return this.service.execute(productId, data);
    }
}
