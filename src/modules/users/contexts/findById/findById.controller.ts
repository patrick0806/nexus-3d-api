import { Controller, Get, Param } from "@nestjs/common";
import { ApiOperation, ApiOkResponse, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";
import { FindByIdService } from "./findById.service";
import { userSchema } from "@shared/dtos/user.dto";
import { Can } from "@nestjs/authorization";
import { AdminPolicy } from "@shared/polices";

@ApiTags(API_TAGS.USERS)
@Controller()
export class FindByIdController {
    constructor(private service: FindByIdService) { }

    @ApiOperation({ summary: 'Find User by id' })
    @ApiOkResponse({ standardSchema: userSchema })
    @Can(AdminPolicy, 'manage')
    @Get(':id')
    async handle(@Param('id') id: string) {
        return this.service.execute(id);
    }
}