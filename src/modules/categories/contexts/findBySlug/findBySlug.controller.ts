import { Public } from "@nestjs/authentication";
import { Controller, Get, Param } from "@nestjs/common";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";
import { FindBySlugService } from "./findBySlug.service";
import { categorySchema } from "@shared/dtos";

@Public()
@ApiTags(API_TAGS.CATEGORIES)
@Controller()
export class FindBySlugController {
    constructor(private service: FindBySlugService) { }

    @ApiOperation({ summary: 'Find category by slug' })
    @ApiOkResponse({ standardSchema: categorySchema })
    @Get(':slug')
    async handle(@Param('slug') slug: string) {
        return this.service.execute(slug)
    }
}