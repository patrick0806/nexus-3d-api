import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
} from '@nestjs/common';
import {
  MfaService,
  PasswordResetService,
  Public,
} from '@nestjs/authentication';
import {
  type ResetPasswordDto,
  resetPasswordSchema,
} from './passwordReset.schema';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';
import { minutes, Throttle } from '@nestjs/throttler';
import { UsersRepository } from '@shared/repository';
import { UserRole } from '@config/database/schema';

@ApiTags(API_TAGS.AUTH)
@Public()
@Controller()
export class PasswordResetController {
  constructor(
    private readonly passwordResetService: PasswordResetService,
    private readonly usersRepository: UsersRepository,
    private readonly mfaService: MfaService,
  ) {}

  @ApiOperation({ summary: 'Reset password with reset token' })
  @Post('password/reset')
  @HttpCode(200)
  @Throttle({ default: { limit: 3, ttl: minutes(15) } })
  async reset(@Body({ schema: resetPasswordSchema }) body: ResetPasswordDto) {
    const result = await this.passwordResetService.reset(
      body.token,
      body.password,
      { signIn: true },
    );
    if (!result) {
      throw new BadRequestException('Invalid or expired link');
    }
    const user = await this.usersRepository.findById(result.userId);
    return {
      mfaRequired: result.signedIn?.session.mfa === 'pending',
      mfaSetupRequired:
        user?.role === UserRole.ADMIN &&
        !(await this.mfaService.isEnrolled(result.userId)),
    };
  }
}
