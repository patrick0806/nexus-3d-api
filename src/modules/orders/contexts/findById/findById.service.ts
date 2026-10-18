import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { UserRole } from '@config/database/schema';
import type { AuthUser } from '@modules/auth/auth-types';
import { OrderRepository } from '@shared/repository';
@Injectable()
export class FindOrderByIdService {
    constructor(private readonly orderRepository: OrderRepository) {}
    async execute(user: AuthUser, id: string) {
        const order = await this.orderRepository.findById(id);
        if (!order) throw new NotFoundException(`Order with id: ${id} not found`);
        if (order.userId !== user.id && user.role !== UserRole.ADMIN) throw new ForbiddenException('You cannot access this order');
        return order;
    }
}
