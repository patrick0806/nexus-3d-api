import { Controller, Delete, HttpCode, HttpStatus, Param } from '@nestjs/common';
import { ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { AdminPolicy } from '@shared/polices';
import { DeleteProductVariantService } from './delete.service';

@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class DeleteProductVariantController {
    constructor(private service: DeleteProductVariantService) { }

    @ApiOperation({ summary: 'Delete product variant' })
    @ApiNoContentResponse()
    @Can(AdminPolicy, 'manage')
    @Delete(':productId/variants/:variantId')
    @HttpCode(HttpStatus.NO_CONTENT)
    async handle(
        @Param('productId') productId: string,
        @Param('variantId') variantId: string,
    ): Promise<void> {
        await this.service.execute(productId, variantId);
    }
}
