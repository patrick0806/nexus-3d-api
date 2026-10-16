
import { BadRequestException, Body, Controller, HttpCode, Post } from '@nestjs/common';
import { EmailVerificationService, Public } from '@nestjs/authentication';
import { API_TAGS } from '@shared/constants';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { verifyResponse, verifySchema, type VerifyDTO } from './verify.schema';

@ApiTags(API_TAGS.AUTH)
@Controller()
export class EmailVerifyController {
    constructor(private readonly emailVerificationService: EmailVerificationService) { }

    @Public()
    @ApiOperation({ summary: "Verify email", description: "Verify if user is the owner of the email with a token sended in message" })
    @ApiResponse({ status: 200, standardSchema: verifyResponse })
    @Post('mail/verify')
    @HttpCode(200)
    async verify(@Body({ schema: verifySchema }) { token }: VerifyDTO) {
        const verified = await this.emailVerificationService.verify(token);
        if (!verified) {
            throw new BadRequestException('Invalid or expired link');
        }
        return { email: verified.email, emailVerified: true };
    }
}
