
import {
    Controller,
    HttpCode,
    HttpStatus,
    Post,
    UnauthorizedException,
} from '@nestjs/common';
import {
    Public,
    SignInService,
} from '@nestjs/authentication';
import { ApiNoContentResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';

@ApiTags(API_TAGS.AUTH)
@Public()
@Controller()
export class SignoutController {
    constructor(
        private readonly signInService: SignInService,
    ) { }

    @ApiOperation({ summary: 'Logout route', description: 'Logout invalid the session in the server' })
    @ApiNoContentResponse()
    @Post('sign-out')
    @HttpCode(HttpStatus.NO_CONTENT)
    async signOut(): Promise<void> {
        const signedOut = await this.signInService.signOut();

        if (!signedOut) {
            throw new UnauthorizedException();
        }
    }
}
