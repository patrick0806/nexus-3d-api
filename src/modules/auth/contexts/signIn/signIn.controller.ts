import {
  Body,
  Controller,
  HttpCode,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  Public,
  MfaService,
  SignInService as NestSignInService,
} from '@nestjs/authentication';
import { UserRole } from '@config/database/schema';
import { signInSchema, type SignInDto } from './signIn.schema';
import { SignInService } from './signIn.service';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';
import { minutes, Throttle } from '@nestjs/throttler';

@ApiTags(API_TAGS.AUTH)
@Public()
@Controller()
export class SignInController {
  constructor(
    private readonly service: SignInService,
    private readonly signInService: NestSignInService,
    private readonly mfaService: MfaService,
  ) {}

  @Post('sign-in')
  @ApiOperation({ summary: 'Login' })
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: minutes(10) } })
  async signIn(@Body({ schema: signInSchema }) body: SignInDto) {
    const user = await this.service.execute(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const { session } = await this.signInService.signIn(user.id, {
      method: 'password',
    });
    const mfaSetupRequired =
      user.role === UserRole.ADMIN &&
      !(await this.mfaService.isEnrolled(user.id));

    return {
      mfaRequired: session.mfa === 'pending',
      mfaSetupRequired,
    };
  }
}
