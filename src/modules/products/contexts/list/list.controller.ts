import { Authenticate } from '@nestjs/authentication';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { productSchema } from '@shared/dtos/product.dto';
import { PaginatedResponseSchema } from '@shared/dtos/pagination.dto';
import { ListProductService } from './list.service';
import { listProductSchema, type ListProductRequestDTO } from './list.schema';

@Authenticate({ optional: true })
@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class ListProductController {
    constructor(private service: ListProductService) { }

    @ApiOperation({ summary: 'List products' })
    @ApiOkResponse({ standardSchema: PaginatedResponseSchema(productSchema) })
    @Can.Anyone()
    @Get()
    handle(@Query({ schema: listProductSchema }) filters: ListProductRequestDTO) {
        return this.service.execute(filters);
    }
}
