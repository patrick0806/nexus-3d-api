import { Controller, Get, Query } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Can } from '@nestjs/authorization';
import { API_TAGS } from '@shared/constants';
import { PaginatedResponseSchema } from '@shared/dtos/pagination.dto';
import { ListUsersService } from './list.service';
import { listSchemaDTO, type ListUserDTO } from './list.schema';
import { AdminPolicy } from '@shared/polices';
import { userSchema } from '@shared/dtos/user.dto';

@ApiTags(API_TAGS.USERS)
@Controller()
export class ListUsersController {
    constructor(private service: ListUsersService) { }

    @ApiOperation({ summary: 'List products' })
    @ApiOkResponse({ standardSchema: PaginatedResponseSchema(userSchema) })
    @Can(AdminPolicy, 'manage')
    @Get()
    handle(@Query({ schema: listSchemaDTO }) filters: ListUserDTO) {
        return this.service.execute(filters);
    }
}
