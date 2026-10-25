import { describe, expect, it, vi } from 'vitest';
import { QuoteShippingService } from '@modules/orders/contexts/quoteShipping/quoteShipping.service';
import { FakeShippingProvider } from '@shared/providers';
import type { ShippingProvider } from '@shared/providers';
import { ListOrdersService } from '@modules/orders/contexts/list/list.service';
import { FindOrderByIdService } from '@modules/orders/contexts/findById/findById.service';
import { UpdateOrderStatusService } from '@modules/orders/contexts/updateStatus/updateStatus.service';
import { UserRole } from '@config/database/schema';

describe('OrdersService', () => {
  it('quotes shipping from the destination only', async () => {
    const service = new QuoteShippingService(new FakeShippingProvider(), {
      findById: vi.fn().mockResolvedValue({
        id: 'variant-id',
        sku: 'VARIANT-1',
        status: 'ACTIVE',
        width: '10.00',
        height: '20.00',
        length: '30.00',
        weight: '1.000',
        price: '49.90',
      }),
    } as never, {
      findById: vi.fn().mockResolvedValue({
        id: 'product-id',
        status: 'ACTIVE',
        width: '10.00',
        height: '20.00',
        length: '30.00',
        weight: '1.000',
      }),
    } as never);

    await expect(
      service.execute({
        zipCode: '01001-000',
        state: 'sp',
        items: [{ variantId: 'variant-id', quantity: 1 }],
      }),
    ).resolves.toEqual([
      expect.objectContaining({
        method: 'STANDARD',
        amount: '15.00',
        destinationZipCode: '01001000',
      }),
    ]);
  });

  it('delegates the shipping quote to the provider', async () => {
    const provider = { quote: vi.fn().mockResolvedValue([]) } satisfies ShippingProvider;
    const service = new QuoteShippingService(provider, {
      findById: vi.fn().mockResolvedValue({
        sku: 'VARIANT-1',
        status: 'ACTIVE',
        width: '10',
        height: '10',
        length: '10',
        weight: '1',
        price: '10',
      }),
    } as never, {
      findById: vi.fn().mockResolvedValue({
        status: 'ACTIVE',
        width: '10',
        height: '10',
        length: '10',
        weight: '1',
      }),
    } as never);
    await service.execute({
      zipCode: '01001000',
      state: 'SP',
      items: [{ variantId: 'variant-id', quantity: 2 }],
    });
    expect(provider.quote).toHaveBeenCalledWith({
      zipCode: '01001000',
      state: 'SP',
      products: [{
        id: 'VARIANT-1',
        width: 10,
        height: 10,
        length: 10,
        weight: 1,
        insurance_value: 10,
        quantity: 2,
      }],
    });
  });

  it('scopes regular users to their own orders and leaves admins unscoped', async () => {
    const repository = {
      list: vi.fn().mockResolvedValue({
        page: 1,
        pageSize: 10,
        totalElements: 0,
        totalPages: 0,
        content: [],
      }),
    };
    const service = new ListOrdersService(repository as never);
    await service.execute({ id: 'user-id', role: UserRole.USER } as never, {
      page: 1,
      pageSize: 10,
    });
    expect(repository.list).toHaveBeenLastCalledWith(
      { page: 1, pageSize: 10 },
      { userId: 'user-id', status: undefined },
    );
    await service.execute({ id: 'admin-id', role: UserRole.ADMIN } as never, {
      page: 1,
      pageSize: 10,
    });
    expect(repository.list).toHaveBeenLastCalledWith(
      { page: 1, pageSize: 10 },
      { userId: undefined, status: undefined },
    );
  });

  it('rejects access to another user order', async () => {
    const service = new FindOrderByIdService({
      findByOrderNumber: vi
        .fn()
        .mockResolvedValue({ id: 'order-id', userId: 'owner-id' }),
    } as never, {
      findById: vi.fn().mockResolvedValue({
        status: 'ACTIVE',
        width: '10',
        height: '10',
        length: '10',
        weight: '1',
      }),
    } as never);
    await expect(
      service.execute(
        { id: 'other-id', role: UserRole.USER } as never,
        'ORD-123',
      ),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('enforces the order status transition machine', async () => {
    const repository = {
      findById: vi
        .fn()
        .mockResolvedValue({ id: 'order-id', status: 'CANCELLED' }),
      updateStatus: vi.fn(),
    };
    const service = new UpdateOrderStatusService(repository as never);
    await expect(
      service.execute('order-id', { status: 'PAID' }),
    ).rejects.toMatchObject({ status: 409 });
    expect(repository.updateStatus).not.toHaveBeenCalled();
  });
});
