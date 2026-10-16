import { Body, Controller, Logger, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";
import { CreateCategoryService } from "./create.service";
import { categorySchema } from "@shared/dtos";
import { createCategorySchema, type CreateCategoryDTO } from "./create.schema";
import { CurrentUser } from "@nestjs/authentication";
import type { AuthUser } from "@modules/auth/auth-types";
import { Can } from "@nestjs/authorization";
import { AdminPolicy } from "@shared/polices";

@ApiTags(API_TAGS.CATEGORIES)
@Controller()
export class CreateCategoryController {
    private logger = new Logger('Create Category Context');
    constructor(private service: CreateCategoryService) { }

    @ApiOperation({ summary: 'Create category', description: 'Route to admin create a new category' })
    @ApiResponse({ status: 201, standardSchema: categorySchema })
    @Can(AdminPolicy, 'manage')
    @Post()
    async handle(
        @Body({ schema: createCategorySchema }) data: CreateCategoryDTO,
        @CurrentUser() user: AuthUser
    ) {
        const category = await this.service.execute(data);
        this.logger.log(`Category ${category.name} created with success by ${user.email}`)
        return category;
    }
}