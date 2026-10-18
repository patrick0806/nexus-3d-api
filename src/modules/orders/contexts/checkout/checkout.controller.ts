import { Body, Controller, Headers, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Idempotent } from '@nestjs/idempotency';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '@modules/auth/auth-types';
import { API_TAGS } from '@shared/constants';
import { CheckoutService } from './checkout.service';
import { checkoutSchema, type CheckoutDTO } from './checkout.schema';
import { Can } from '@nestjs/authorization';

@ApiTags(API_TAGS.ORDERS)
@Controller()
export class CheckoutController {
  constructor(private readonly service: CheckoutService) {}

  @Can.Anyone()
  @Post('checkout')
  @Idempotent({
    required: true,
    scope: { http: (request) => request.user?.id },
    ttl: '24h',
    lockTtl: '60s',
  })
  @ApiOperation({ summary: 'Create an order through checkout' })
  handle(
    @CurrentUser() user: AuthUser,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body({ schema: checkoutSchema }) data: CheckoutDTO,
  ) {
    return this.service.execute(user.id, user.email, data, idempotencyKey);
  }
}
