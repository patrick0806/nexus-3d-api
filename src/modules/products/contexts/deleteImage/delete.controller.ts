import { Controller, Delete, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { AdminPolicy } from '@shared/polices';
import { DeleteProductImageService } from './delete.service';

@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class DeleteProductImageController {
    constructor(private service: DeleteProductImageService) { }

    @ApiOperation({ summary: 'Delete a product image from storage and database' })
    @ApiNoContentResponse()
    @Can(AdminPolicy, 'manage')
    @HttpCode(HttpStatus.NO_CONTENT)
    @Delete(':productId/images/:imageId')
    async handle(
        @Param('productId') productId: string,
        @Param('imageId') imageId: string,
    ): Promise<void> {
        await this.service.execute(productId, imageId);
    }
}
