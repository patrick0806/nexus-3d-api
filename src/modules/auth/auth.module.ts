import { Module } from '@nestjs/common';
import { SessionAuth } from '@shared/providers';
import { UsersRepository } from '@shared/repository';
import { SignInController } from './contexts/signIn/signIn.controller';
import { SignUpController } from './contexts/signUp/signUp.controller';
import { SignInService } from './contexts/signIn/signIn.service';
import { SignUpService } from './contexts/signUp/signUp.service';
import { EmailVerificationMailer } from '@shared/mail/verifyEmail.mailer';
import { EmailVerifyController } from './contexts/verify/verify.controller';
import { EmailVerificationController } from './contexts/verification/verification.controller';
import { PasswordForgotController } from './contexts/passwordForgot/passwordForgot.controller';
import { PasswordResetController } from './contexts/passwordReset/passwordReset.controller';
import { PasswordResetMailer } from '@shared/mail/passwordResetEmail.mailer';
import { SignoutController } from './contexts/signout/signout.controller';
import { AdminMfaController } from './contexts/mfa/admin-mfa.controller';
import { MfaVerificationController } from './contexts/mfa/mfa-verification.controller';
import { AdminPolicy } from '@shared/polices';
@Module({
  imports: [],
  controllers: [
    SignInController,
    SignUpController,
    EmailVerificationController,
    EmailVerifyController,
    PasswordForgotController,
    PasswordResetController,
    SignoutController,
    AdminMfaController,
    MfaVerificationController,
  ],
  providers: [
    SessionAuth,
    UsersRepository,
    EmailVerificationMailer,
    PasswordResetMailer,
    SignInService,
    SignUpService,
    AdminPolicy,
  ],
})
export class AuthModule {}
