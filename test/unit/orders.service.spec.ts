import { describe, expect, it, vi } from 'vitest';
import { QuoteShippingService } from '@modules/orders/contexts/quoteShipping/quoteShipping.service';
import { FakeShippingProvider } from '@shared/providers';
import { ListOrdersService } from '@modules/orders/contexts/list/list.service';
import { FindOrderByIdService } from '@modules/orders/contexts/findById/findById.service';
import { UpdateOrderStatusService } from '@modules/orders/contexts/updateStatus/updateStatus.service';
import { UserRole } from '@config/database/schema';

describe('OrdersService', () => {
  it('quotes shipping from the destination only', async () => {
    const service = new QuoteShippingService(new FakeShippingProvider());

    await expect(
      service.execute({ zipCode: '01001-000', state: 'sp' }),
    ).resolves.toEqual([
      expect.objectContaining({
        method: 'STANDARD',
        amount: '15.00',
        destinationZipCode: '01001000',
      }),
    ]);
  });

  it('delegates the shipping quote to the provider', async () => {
    const provider = { quote: vi.fn().mockResolvedValue([]) };
    const service = new QuoteShippingService(provider as never);
    await service.execute({ zipCode: '01001000', state: 'SP' });
    expect(provider.quote).toHaveBeenCalledWith({
      zipCode: '01001000',
      state: 'SP',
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
