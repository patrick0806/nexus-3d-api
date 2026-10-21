import { Controller, Headers, Post, Query } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import { MercadoPagoWebhookService } from './mercadoPagoWebhook.service';
import { Public } from '@nestjs/authentication';
import { API_TAGS } from '@shared/constants';
import { ApiTags } from '@nestjs/swagger';

@ApiTags(API_TAGS.WEBHOOKS)
@Public()
@Controller('webhooks/mercado-pago')
export class MercadoPagoWebhookController {
  constructor(private readonly service: MercadoPagoWebhookService) { }

  @Post()
  handle(
    @Headers('x-signature') signature: string,
    @Headers('x-request-id') requestId: string,
    @Query('data.id') paymentId: string,
    @Query('type') type?: string,
  ) {
    return this.service.execute({ signature, requestId, paymentId, type });
  }
}
