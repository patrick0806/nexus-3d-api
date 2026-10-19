import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@config/database/schema';
import type { AuthUser } from '@modules/auth/auth-types';
import { OrderRepository } from '@shared/repository';
@Injectable()
export class FindOrderByIdService {
  constructor(private readonly orderRepository: OrderRepository) { }
  async execute(user: AuthUser, orderNumber: string) {
    const order = await this.orderRepository.findByOrderNumber(orderNumber);
    if (!order)
      throw new NotFoundException(
        `Order with number: ${orderNumber} not found`,
      );
    if (order.userId !== user.id && user.role !== UserRole.ADMIN) {
      console.log(order.userId, user.id, user.role)
      throw new ForbiddenException('You cannot access this order');
    }
    return order;
  }
}
