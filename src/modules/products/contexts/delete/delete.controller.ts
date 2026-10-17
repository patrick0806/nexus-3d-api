import { Controller, Delete, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { AdminPolicy } from '@shared/polices';
import { DeleteProductService } from './delete.service';

@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class DeleteProductController {
    constructor(private service: DeleteProductService) { }

    @ApiOperation({ summary: 'Delete product' })
    @ApiNoContentResponse()
    @Can(AdminPolicy, 'manage')
    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    async handle(@Param('id') id: string): Promise<void> {
        await this.service.execute(id);
    }
}
