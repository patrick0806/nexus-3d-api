import { UserRole } from "@config/database/schema";
import { Body, Controller, Logger, Param, Patch } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";
import { Roles } from "@shared/decorators/roles.decorator";
import { UpdateCategoryService } from "./update.service";
import { categorySchema } from "@shared/dtos";
import { updateCategorySchema, type UpdateCategoryDTO } from "./update.schema";
import { CurrentUser } from "@nestjs/authentication";
import type { AuthUser } from "@modules/auth/auth-types";
import { AdminPolicy } from "@shared/polices";
import { Can } from "@nestjs/authorization";

@ApiTags(API_TAGS.CATEGORIES)
@Roles(UserRole.ADMIN)
@Controller()
export class UpdateCategoryController {
    private logger = new Logger('Create Update Context');
    constructor(private service: UpdateCategoryService) { }

    @ApiOperation({ summary: 'Update category', description: 'Route to admin update a category' })
    @ApiResponse({ status: 201, standardSchema: categorySchema })
    @Can(AdminPolicy, 'manage')
    @Patch(':id')
    async handle(
        @Param('id') id: string,
        @Body({ schema: updateCategorySchema }) data: UpdateCategoryDTO,
        @CurrentUser() user: AuthUser
    ) {
        const category = await this.service.execute(id, data);
        this.logger.log(`Category ${category.name} updated with success by ${user.email}`)
        return category;
    }
}