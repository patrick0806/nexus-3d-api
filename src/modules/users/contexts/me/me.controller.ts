import { Controller, Get } from "@nestjs/common";
import { CurrentUser } from '@nestjs/authentication';
import type { User } from '@config/database/schema';
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { API_TAGS } from "@shared/constants";

@ApiTags(API_TAGS.USERS)
@Controller('me')
export class MeController {

    @ApiOperation({ summary: "Get the current sigin user data" })
    @Get()
    handle(@CurrentUser() user: User) {
        return user;
    }
}