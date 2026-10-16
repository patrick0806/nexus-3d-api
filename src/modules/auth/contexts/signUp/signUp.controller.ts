
import { Body, Controller, Post } from '@nestjs/common';
import { Public, SignInService as NestSignInService, EmailVerificationService } from '@nestjs/authentication';
import { SignUpService } from './signUp.service';
import { signUpSchema, type SignUpDto } from './signUp.schema';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';
import { minutes, Throttle } from '@nestjs/throttler';

@ApiTags(API_TAGS.AUTH)
@Public()
@Controller()
export class SignUpController {
    constructor(
        private readonly service: SignUpService,
        private readonly signInService: NestSignInService,
        private readonly emailVerificationService: EmailVerificationService,
    ) { }

    @ApiOperation({ summary: "Register user route" })
    @Throttle({ default: { limit: 3, ttl: minutes(10) } })
    @Post('sign-up')
    async signUp(@Body({ schema: signUpSchema }) body: SignUpDto) {
        const user = await this.service.execute(body.name, body.email, body.password);
        await this.signInService.signIn(user.id, { method: 'password' });
        await this.emailVerificationService.send(user);
        delete user.password
        return user;
    }
}
