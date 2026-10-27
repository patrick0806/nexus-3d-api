import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { API_TAGS } from '@shared/constants';
import { QuoteShippingService } from './quote.service';
import { quoteShippingSchema, type QuoteShippingDTO } from './quote.schema';

@Public()
@ApiTags(API_TAGS.SHIPPING)
@Controller()
export class QuoteShippingController {
  constructor(private readonly service: QuoteShippingService) {}

  @Post('quote')
  @HttpCode(200)
  @ApiOperation({ summary: 'Quote shipping cost by destination' })
  handle(@Body({ schema: quoteShippingSchema }) data: QuoteShippingDTO) {
    return this.service.execute(data);
  }
}
