import { Body, Controller, Post } from '@nestjs/common';
import { Can } from '@nestjs/authorization';
import {
  validateCouponSchema,
  type ValidateCouponDTO,
} from './validate.schema';
import { ValidateCouponService } from './validate.service';
import { API_TAGS } from '@shared/constants';
import { ApiTags } from '@nestjs/swagger';
import { Public } from '@nestjs/authentication';

@Public()
@ApiTags(API_TAGS.COUPONS)
@Controller()
export class ValidateCouponController {
  constructor(private readonly service: ValidateCouponService) { }
  @Post('validate')
  handle(@Body({ schema: validateCouponSchema }) data: ValidateCouponDTO) {
    return this.service.execute(data);
  }
}
