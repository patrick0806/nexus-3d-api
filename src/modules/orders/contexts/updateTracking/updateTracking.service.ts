import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderRepository } from '@shared/repository';
import type { UpdateTrackingDTO } from './updateTracking.schema';
import { UsersRepository } from '@shared/repository';
import {
  OrderNotificationMailer,
  toOrderNotificationData,
} from '@shared/mail/orderNotification.mailer';
@Injectable()
export class UpdateTrackingService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly usersRepository: UsersRepository,
    private readonly notificationMailer: OrderNotificationMailer,
  ) {}
  async execute(id: string, { trackingCode }: UpdateTrackingDTO) {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundException(`Order with id: ${id} not found`);
    const updated = await this.orderRepository.updateTrackingCode(
      id,
      trackingCode,
    );
    if (updated) {
      const customer = await this.usersRepository.findById(updated.userId);
      if (customer)
        void this.notificationMailer
          .send(customer.email, 'tracking', {
            ...toOrderNotificationData({
              ...order,
              ...updated,
              items: order.items,
              payment: order.payment,
            }),
          })
          .catch(() => undefined);
    }
    return updated;
  }
}
