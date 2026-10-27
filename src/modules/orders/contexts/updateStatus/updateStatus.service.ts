import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderRepository } from '@shared/repository';
import type { Order } from '@config/database/schema';
import type { UpdateOrderStatusDTO } from './updateStatus.schema';
import { UsersRepository } from '@shared/repository';
import {
  OrderNotificationMailer,
  toOrderNotificationData,
} from '@shared/mail/orderNotification.mailer';
const transitions: Record<Order['status'], readonly Order['status'][]> = {
  PENDING_PAYMENT: ['PAID', 'CANCELLED'],
  PAID: ['COMPLETED'],
  CANCELLED: [],
  COMPLETED: [],
};
@Injectable()
export class UpdateOrderStatusService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly usersRepository: UsersRepository,
    private readonly notificationMailer: OrderNotificationMailer,
  ) {}
  async execute(id: string, { status }: UpdateOrderStatusDTO) {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundException(`Order with id: ${id} not found`);
    if (!transitions[order.status].includes(status))
      throw new ConflictException(
        `Cannot change order from ${order.status} to ${status}`,
      );
    const updated = await this.orderRepository.updateStatus(id, status);
    if (updated && status === 'PAID') {
      const user = await this.usersRepository.findById(updated.userId);
      if (user)
        void this.notificationMailer
          .send(user.email, 'paid', {
            ...toOrderNotificationData({
              ...order,
              ...updated,
              items: order.items,
              payment: order.payment
                ? { ...order.payment, status: 'PAID' }
                : undefined,
            }),
          })
          .catch(() => undefined);
    }
    return updated;
  }
}
export { transitions as orderStatusTransitions };
