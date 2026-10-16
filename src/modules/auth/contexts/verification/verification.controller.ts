
import { ConflictException, Controller, HttpCode, Post } from '@nestjs/common';
import { CurrentUser, EmailVerificationService, Public } from '@nestjs/authentication';
import type { User } from '@config/database/schema';
import { API_TAGS } from '@shared/constants';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

@ApiTags(API_TAGS.AUTH)
@Public()
@Controller()
export class EmailVerificationController {
    constructor(private readonly emailVerificationService: EmailVerificationService) { }

    @ApiOperation({ summary: "Resend verification", description: "Resend the verification mail to signin user" })
    @ApiResponse({ status: 202 })
    @Post('mail/verification')
    @HttpCode(202)
    async resend(@CurrentUser() user: User) {
        if (user.emailVerified) {
            throw new ConflictException('Email address already verified');
        }
        await this.emailVerificationService.send(user);
    }
}
