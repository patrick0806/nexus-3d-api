import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';
import { MelhorEnvioShippingProvider } from '@shared/providers';

@Public()
@ApiTags(API_TAGS.ORDERS)
@Controller('shipping/auth')
export class QuoteShippingAuthController {
  constructor(private readonly provider: MelhorEnvioShippingProvider) {}

  @Get('authorize')
  authorize() {
    return { authorizationUrl: this.provider.getAuthorizationUrl() };
  }

  @Get('callback')
  async callback(@Query('code') code?: string, @Query('state') state?: string) {
    if (!code) throw new BadRequestException('OAuth code is required');
    await this.provider.authorize(code, state);
    return { authenticated: true };
  }
}
