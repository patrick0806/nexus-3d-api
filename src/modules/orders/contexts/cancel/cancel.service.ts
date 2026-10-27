import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@config/database/schema';
import type { AuthUser } from '@modules/auth/auth-types';
import { OrderRepository } from '@shared/repository';
import { UsersRepository } from '@shared/repository';
import {
  OrderNotificationMailer,
  toOrderNotificationData,
} from '@shared/mail/orderNotification.mailer';
@Injectable()
export class CancelOrderService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly usersRepository: UsersRepository,
    private readonly notificationMailer: OrderNotificationMailer,
  ) {}
  async execute(user: AuthUser, id: string) {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundException(`Order with id: ${id} not found`);
    if (user.role !== UserRole.ADMIN && order.userId !== user.id)
      throw new NotFoundException(`Order with id: ${id} not found`);
    if (order.status !== 'PENDING_PAYMENT' || order.paymentStatus !== 'PENDING')
      throw new ConflictException(
        'Only pending payment orders can be cancelled',
      );
    const cancelled = await this.orderRepository.cancel(id);
    const customer = await this.usersRepository.findById(order.userId);
    if (cancelled && customer)
      void this.notificationMailer
        .send(customer.email, 'cancelled', {
          ...toOrderNotificationData({
            ...order,
            ...cancelled,
            items: order.items,
            payment: order.payment
              ? { ...order.payment, status: 'CANCELLED' }
              : undefined,
          }),
        })
        .catch(() => undefined);
    return cancelled;
  }
}
