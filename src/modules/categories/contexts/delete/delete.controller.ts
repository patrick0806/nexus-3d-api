import { Controller, Delete, HttpCode, HttpStatus, Logger, Param } from "@nestjs/common";
import { ApiNoContentResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";
import { DeleteCategoryService } from "./delete.service";
import { Can } from "@nestjs/authorization";
import { AdminPolicy } from "@shared/polices";

@ApiTags(API_TAGS.CATEGORIES)
@Controller()
export class DeleteCategoryController {
    private logger = new Logger('Delete Category Context')
    constructor(private service: DeleteCategoryService) { }

    @ApiOperation({ summary: 'Delete product' })
    @ApiNoContentResponse()
    @Can(AdminPolicy, 'manage')
    @HttpCode(HttpStatus.NO_CONTENT)
    @Delete(':id')
    async hanlder(@Param('id') id: string) {
        await this.service.execute(id)
        this.logger.log(`Category with id: ${id} deleted with success`)
    }
}