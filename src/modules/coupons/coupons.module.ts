import { Module } from '@nestjs/common';
import { AdminPolicy } from '@shared/polices';
import { CouponRepository } from '@shared/repository';
import { CreateCouponController } from './contexts/create/create.controller';
import { ListCouponsController } from './contexts/list/list.controller';
import { UpdateCouponController } from './contexts/update/update.controller';
import { DeleteCouponController } from './contexts/delete/delete.controller';
import { ValidateCouponController } from './contexts/validate/validate.controller';
import { CreateCouponService } from './contexts/create/create.service';
import { ListCouponsService } from './contexts/list/list.service';
import { UpdateCouponService } from './contexts/update/update.service';
import { DeleteCouponService } from './contexts/delete/delete.service';
import { ValidateCouponService } from './contexts/validate/validate.service';

@Module({
  controllers: [
    CreateCouponController,
    ListCouponsController,
    UpdateCouponController,
    DeleteCouponController,
    ValidateCouponController,
  ],
  providers: [
    CreateCouponService,
    ListCouponsService,
    UpdateCouponService,
    DeleteCouponService,
    ValidateCouponService,
    CouponRepository,
    AdminPolicy,
  ],
})
export class CouponsModule {}
