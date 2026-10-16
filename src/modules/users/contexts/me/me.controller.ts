import { Controller, Get } from "@nestjs/common";
import { CurrentUser } from '@nestjs/authentication';
import type { User } from '@config/database/schema';
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";
import { Can } from "@nestjs/authorization";
import { UserPolicy } from "@shared/polices";

@ApiTags(API_TAGS.USERS)
@Controller('me')
export class MeController {

    @ApiOperation({ summary: "Get the current sigin user data" })
    @Can(UserPolicy, `manage`)
    @Get()
    handle(@CurrentUser() user: User) {
        return user;
    }
}