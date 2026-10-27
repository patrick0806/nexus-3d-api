import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderRepository } from '@shared/repository';
import type { UpdateOrderAddressDTO } from './updateAddress.schema';

@Injectable()
export class UpdateOrderAddressService {
  constructor(private readonly orderRepository: OrderRepository) {}

  async execute(id: string, address: UpdateOrderAddressDTO) {
    const order = await this.orderRepository.findById(id);
    if (!order) throw new NotFoundException(`Order with id: ${id} not found`);

    return this.orderRepository.updateShippingAddress(id, address);
  }
}
