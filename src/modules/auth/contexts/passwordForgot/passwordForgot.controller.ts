
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { PasswordResetService, Public } from '@nestjs/authentication';
import { type EmailDto, emailSchema } from './passwordForgot.schema';
import { ApiAcceptedResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';

@ApiTags(API_TAGS.AUTH)
@Public()
@Controller()
export class PasswordForgotController {
    constructor(private readonly passwordResetService: PasswordResetService) { }

    @ApiOperation({ summary: "Forgot password", description: "User forgot passwor and asks for reset password" })
    @ApiAcceptedResponse()
    @Post('password/forgot')
    @HttpCode(202)
    forgot(@Body({ schema: emailSchema }) body: EmailDto) {
        this.passwordResetService.request(body.email);
    }
}
