import { Body, Controller, Param, Post } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { AdminPolicy } from '@shared/polices';
import { productImageSchema } from '@shared/dtos/product.dto';
import { CreateProductImageService } from './create.service';
import { createProductImageSchema, type CreateProductImageDTO } from './create.schema';

@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class CreateProductImageController {
    constructor(private service: CreateProductImageService) { }

    @ApiOperation({ summary: 'Save an uploaded product image' })
    @ApiResponse({ status: 201, standardSchema: productImageSchema })
    @Can(AdminPolicy, 'manage')
    @Post(':productId/images')
    handle(
        @Param('productId') productId: string,
        @Body({ schema: createProductImageSchema }) data: CreateProductImageDTO,
    ) {
        return this.service.execute(productId, data);
    }
}
