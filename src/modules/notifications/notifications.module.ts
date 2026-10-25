import { Module } from '@nestjs/common';
import { OrderCreatedNotificationService } from './contexts/orderCreated/orderCreated.service';
import { PaymentStatusUpdatedNotificationService } from './contexts/paymentStatusUpdated/paymentStatusUpdated.service';

@Module({
  providers: [
    OrderCreatedNotificationService,
    PaymentStatusUpdatedNotificationService,
  ],
})
export class NotificationsModule {}
