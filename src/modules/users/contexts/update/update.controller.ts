import { Body, Controller, Patch } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@modules/auth/auth-types';
import { API_TAGS } from '@shared/constants';
import { userSchema } from '@shared/dtos/user.dto';
import { UserPolicy } from '@shared/polices';
import { updateUserSchema, type UpdateUserDTO } from './update.schema';
import { UpdateUserService } from './update.service';

@ApiTags(API_TAGS.USERS)
@Controller('me')
export class UpdateUserController {
    constructor(private readonly service: UpdateUserService) { }

    @ApiOperation({ summary: 'Update the current user' })
    @ApiOkResponse({ standardSchema: userSchema })
    @Can(UserPolicy, 'manage')
    @Patch()
    handle(
        @Body({ schema: updateUserSchema }) data: UpdateUserDTO,
        @CurrentUser() user: AuthUser,
    ) {
        return this.service.execute(user.id, data);
    }
}
