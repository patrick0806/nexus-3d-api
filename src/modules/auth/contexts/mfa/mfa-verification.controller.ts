import {
  Body,
  Controller,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import { Public, SignInService } from '@nestjs/authentication';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { minutes, Throttle } from '@nestjs/throttler';
import { API_TAGS } from '@shared/constants';
import {
  mfaCodeSchema,
  recoveryCodeSchema,
  type MfaCodeDto,
  type RecoveryCodeDto,
} from './mfa.schema';

@ApiTags(API_TAGS.AUTH)
@Public()
@Controller()
export class MfaVerificationController {
  constructor(private readonly signInService: SignInService) {}

  @Post('mfa/verify')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: minutes(10) } })
  @ApiOperation({ summary: 'Complete login with an authenticator code' })
  async verify(@Body({ schema: mfaCodeSchema }) body: MfaCodeDto) {
    const issued = await this.signInService.completeMfa({ code: body.code });
    if (!issued) {
      throw new UnauthorizedException('Invalid or expired MFA code');
    }
    return { mfaVerified: true };
  }

  @Post('mfa/recovery')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: minutes(10) } })
  @ApiOperation({ summary: 'Complete login with a recovery code' })
  async recovery(@Body({ schema: recoveryCodeSchema }) body: RecoveryCodeDto) {
    const issued = await this.signInService.completeMfa({
      recoveryCode: body.recoveryCode,
    });
    if (!issued) {
      throw new UnauthorizedException('Invalid or expired recovery code');
    }
    return { mfaVerified: true };
  }
}
