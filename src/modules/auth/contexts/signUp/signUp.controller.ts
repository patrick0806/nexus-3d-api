
import { Body, Controller, Post } from '@nestjs/common';
import { Public, SignInService as NestSignInService, EmailVerificationService } from '@nestjs/authentication';
import { SignUpService } from './signUp.service';
import { signUpSchema, type SignUpDto } from './signUp.schema';

@Public()
@Controller()
export class SignUpController {
    constructor(
        private readonly service: SignUpService,
        private readonly signInService: NestSignInService,
        private readonly emailVerificationService: EmailVerificationService,
    ) { }

    @Post('sign-up')
    async signUp(@Body({ schema: signUpSchema }) body: SignUpDto) {
        const user = await this.service.execute(body.name, body.email, body.password);
        await this.signInService.signIn(user.id, { method: 'password' });
        await this.emailVerificationService.send(user);
        return user;
    }
}
