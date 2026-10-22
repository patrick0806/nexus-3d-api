import { Injectable } from '@nestjs/common';
import { UserRole, type Order } from '@config/database/schema';
import type { AuthUser } from '@modules/auth/auth-types';
import { OrderRepository } from '@shared/repository';
import type { ListOrderDTO } from './list.schema';
@Injectable()
export class ListOrdersService {
  constructor(private readonly orderRepository: OrderRepository) {}
  execute(user: AuthUser, filters: ListOrderDTO) {
    return this.orderRepository.list(filters, {
      userId: user.role === UserRole.ADMIN ? undefined : user.id,
      status: filters.status as Order['status'] | undefined,
      orderNumber: filters.orderNumber,
      name: filters.name,
      email: filters.email,
    });
  }
}
