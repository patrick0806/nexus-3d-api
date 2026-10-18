import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { OrderRepository } from '@shared/repository';
import type { Order } from '@config/database/schema';
import type { UpdateOrderStatusDTO } from './updateStatus.schema';
const transitions: Record<Order['status'], readonly Order['status'][]> = { PENDING_PAYMENT: ['PAID', 'CANCELLED'], PAID: ['COMPLETED'], CANCELLED: [], COMPLETED: [] };
@Injectable()
export class UpdateOrderStatusService {
    constructor(private readonly orderRepository: OrderRepository) {}
    async execute(id: string, { status }: UpdateOrderStatusDTO) {
        const order = await this.orderRepository.findById(id);
        if (!order) throw new NotFoundException(`Order with id: ${id} not found`);
        if (!transitions[order.status].includes(status)) throw new ConflictException(`Cannot change order from ${order.status} to ${status}`);
        return this.orderRepository.updateStatus(id, status);
    }
}
export { transitions as orderStatusTransitions };
