import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UpdateOrderAddressService } from './updateAddress.service';

const address = {
  recipientName: 'Customer',
  zipCode: '01001-000',
  street: 'Rua Nova',
  number: '10',
  neighborhood: 'Centro',
  city: 'São Paulo',
  state: 'SP',
};

describe('UpdateOrderAddressService', () => {
  it('updates the shipping address of an existing order', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue({ id: 'order-1' }),
      updateShippingAddress: vi
        .fn()
        .mockResolvedValue({ id: 'order-1', shippingAddressSnapshot: address }),
    };
    await expect(
      new UpdateOrderAddressService(repository as never).execute(
        'order-1',
        address,
      ),
    ).resolves.toMatchObject({ shippingAddressSnapshot: address });
    expect(repository.updateShippingAddress).toHaveBeenCalledWith(
      'order-1',
      address,
    );
  });

  it('rejects a missing order', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(undefined),
      updateShippingAddress: vi.fn(),
    };
    await expect(
      new UpdateOrderAddressService(repository as never).execute(
        'missing',
        address,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.updateShippingAddress).not.toHaveBeenCalled();
  });
});
