import {
  BadRequestException,
  Body,
  Controller,
  HttpCode,
  Post,
} from '@nestjs/common';
import { CurrentUser, MfaService, SignInService } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { minutes, Throttle } from '@nestjs/throttler';
import { API_TAGS } from '@shared/constants';
import type { AuthUser } from '@modules/auth/auth-types';
import { AdminPolicy } from '@shared/polices';
import { mfaCodeSchema, type MfaCodeDto } from './mfa.schema';

@ApiTags(API_TAGS.AUTH)
@Controller()
export class AdminMfaController {
  constructor(
    private readonly mfaService: MfaService,
    private readonly signInService: SignInService,
  ) {}

  @Post('admin/mfa/enroll')
  @Can(AdminPolicy, 'enroll')
  @Throttle({ default: { limit: 3, ttl: minutes(10) } })
  @ApiOperation({ summary: 'Start Google Authenticator enrollment' })
  async enroll(@CurrentUser() user: AuthUser) {
    const enrollment = await this.mfaService.enroll(user.id, user.email);
    return {
      issuer: 'Nexus 3D',
      account: user.email,
      secret: enrollment.secret,
      otpauthUri: enrollment.uri,
    };
  }

  @Post('admin/mfa/confirm')
  @HttpCode(200)
  @Can(AdminPolicy, 'enroll')
  @Throttle({ default: { limit: 5, ttl: minutes(10) } })
  @ApiOperation({ summary: 'Confirm Google Authenticator enrollment' })
  async confirm(
    @CurrentUser() user: AuthUser,
    @Body({ schema: mfaCodeSchema }) body: MfaCodeDto,
  ) {
    const confirmed = await this.signInService.confirmMfa(user.id, body.code);
    if (!confirmed) {
      throw new BadRequestException('Invalid or expired OTP code');
    }

    const recoveryCodes = await this.mfaService.generateRecoveryCodes(user.id);
    return { mfaVerified: true, recoveryCodes };
  }
}
