import { Authenticate } from "@nestjs/authentication";
import { Controller, Get, Param } from "@nestjs/common";
import { Can } from "@nestjs/authorization";
import { ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";
import { FindBySlugService } from "./findBySlug.service";
import { productSchema } from "@shared/dtos";

@Authenticate({ optional: true })
@ApiTags(API_TAGS.PRODUCTS)
@Controller()
export class FindBySlugController {
    constructor(private service: FindBySlugService) { }

    @ApiOperation({ summary: 'Find product by slug' })
    @ApiOkResponse({ standardSchema: productSchema })
    @Can.Anyone()
    @Get(':slug')
    async handle(@Param('slug') slug: string) {
        return this.service.execute(slug)
    }
}
