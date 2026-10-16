
import { Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { Public, SignInService as NestSignInService } from '@nestjs/authentication';
import { signInSchema, type SignInDto } from './signIn.schema';
import { SignInService } from './signIn.service';

@Public()
@Controller()
export class SignInController {
    constructor(
        private readonly service: SignInService,
        private readonly signInService: NestSignInService,
    ) { }

    @Post('sign-in')
    @HttpCode(200)
    async signIn(@Body({ schema: signInSchema }) body: SignInDto) {
        const user = await this.service.execute(body.email, body.password);
        if (!user) {
            throw new UnauthorizedException('Invalid email or password');
        }
        const { session } = await this.signInService.signIn(user.id, { method: 'password' });
        return { mfaRequired: session.mfa === 'pending' };
    }
}
