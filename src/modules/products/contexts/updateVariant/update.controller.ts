import { Body, Controller, Param, Patch } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { AdminPolicy } from '@shared/polices';
import { productVariantSchema } from '@shared/dtos/product.dto';
import { UpdateProductVariantService } from './update.service';
import { updateProductVariantSchema, type UpdateProductVariantDTO } from './update.schema';

@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class UpdateProductVariantController {
    constructor(private service: UpdateProductVariantService) { }

    @ApiOperation({ summary: 'Update product variant' })
    @ApiResponse({ status: 200, standardSchema: productVariantSchema })
    @Can(AdminPolicy, 'manage')
    @Patch(':productId/variants/:variantId')
    async handle(
        @Param('productId') productId: string,
        @Param('variantId') variantId: string,
        @Body({ schema: updateProductVariantSchema }) data: UpdateProductVariantDTO,
    ) {
        return this.service.execute(productId, variantId, data);
    }
}
