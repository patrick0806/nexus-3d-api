
import { Module } from '@nestjs/common';
import { SessionAuth } from '@shared/providers';
import { UsersRepository } from '@shared/repository';
import { SignInController } from './contexts/signIn/signIn.controller';
import { SignUpController } from './contexts/signUp/signUp.controller';
import { SignInService } from './contexts/signIn/signIn.service';
import { SignUpService } from './contexts/signUp/signUp.service';
import { EmailVerificationMailer } from '@shared/mail/verifyEmail.mailer';

@Module({
    imports: [],
    controllers: [
        SignInController,
        SignUpController,
    ],
    providers: [
        SessionAuth,
        UsersRepository,
        EmailVerificationMailer,
        SignInService,
        SignUpService,
    ],
})
export class AuthModule { }
