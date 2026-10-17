import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { AdminPolicy } from '@shared/polices';
import { productVariantSchema } from '@shared/dtos/product.dto';
import { CreateProductVariantService } from './create.service';
import { createProductVariantSchema, type CreateProductVariantDTO } from './create.schema';

@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class CreateProductVariantController {
    constructor(private service: CreateProductVariantService) { }

    @ApiOperation({ summary: 'Add a variant to a product' })
    @ApiResponse({ status: 201, standardSchema: productVariantSchema })
    @Can(AdminPolicy, 'manage')
    @Post(':productId/variants')
    handle(
        @Param('productId') productId: string,
        @Body({ schema: createProductVariantSchema }) data: CreateProductVariantDTO,
    ) {
        return this.service.execute(productId, data);
    }
}
