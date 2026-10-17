import { Controller, Get, Query } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";
import { ListService } from "./list.service";
import { PaginatedResponseSchema } from "@shared/dtos/pagination.dto";
import type { ListRequestDTO } from "./list.schema";
import { categorySchema } from "@shared/dtos";
import { Can } from "@nestjs/authorization";
import { Authenticate } from "@nestjs/authentication";

@Authenticate({ optional: true })
@ApiTags(API_TAGS.CATEGORIES)
@Controller()
export class ListController {
    constructor(private service: ListService) { }

    @ApiOperation({ summary: 'List categories' })
    @ApiOkResponse({ standardSchema: PaginatedResponseSchema(categorySchema) })
    @Can.Anyone()
    @Get()
    async handle(
        @Query() filters: ListRequestDTO,
    ) {
        return this.service.execute(filters)
    }
}