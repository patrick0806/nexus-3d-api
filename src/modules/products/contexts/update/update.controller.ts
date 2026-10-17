import { Body, Controller, Patch, Param } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { AdminPolicy } from '@shared/polices';
import { productSchema } from '@shared/dtos';
import { UpdateProductService } from './update.service';
import { updateProductSchema, type UpdateProductDTO } from './update.schema';

@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class UpdateProductController {
    constructor(private service: UpdateProductService) { }

    @ApiOperation({ summary: 'Update product and its categories' })
    @ApiResponse({ status: 200, standardSchema: productSchema })
    @Can(AdminPolicy, 'manage')
    @Patch(':id')
    async handle(
        @Param('id') id: string,
        @Body({ schema: updateProductSchema }) data: UpdateProductDTO,
    ) {
        return this.service.execute(id, data);
    }
}
