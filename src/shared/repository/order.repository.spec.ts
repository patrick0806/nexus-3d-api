import { describe, expect, it, vi } from 'vitest';
import { OrderRepository } from './order.repository';

function mutation<T>(result: T) {
  const query = {
    values: vi.fn(),
    set: vi.fn(),
    where: vi.fn(),
    returning: vi.fn().mockResolvedValue(result),
  };
  query.values.mockReturnValue(query);
  query.set.mockReturnValue(query);
  query.where.mockReturnValue(query);
  return query;
}

function selectOne<T>(result: T) {
  const query = {
    from: vi.fn(),
    innerJoin: vi.fn(),
    where: vi.fn().mockResolvedValue(result),
  };
  query.from.mockReturnValue(query);
  query.innerJoin.mockReturnValue(query);
  return query;
}

function paged<T>(result: T) {
  const query = {
    from: vi.fn(),
    innerJoin: vi.fn(),
    where: vi.fn(),
    limit: vi.fn(),
    offset: vi.fn().mockResolvedValue(result),
  };
  query.from.mockReturnValue(query);
  query.innerJoin.mockReturnValue(query);
  query.where.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  return query;
}

describe('OrderRepository', () => {
  it('creates orders and items through the provided executor', async () => {
    const order = { id: 'order-1' };
    const item = { id: 'item-1' };
    const executor = {
      insert: vi
        .fn()
        .mockReturnValueOnce(mutation([order]))
        .mockReturnValueOnce(mutation([item])),
    };
    const repository = new OrderRepository({} as never);
    await expect(
      repository.create({ userId: 'user-1' } as never, executor as never),
    ).resolves.toBe(order);
    await expect(
      repository.createItem({ orderId: 'order-1' } as never, executor as never),
    ).resolves.toBe(item);
  });

  it('hydrates an order with its user, items and payment', async () => {
    const order = { id: 'order-1', userId: 'user-1', totalAmount: '100.00' };
    const user = { name: 'Customer', email: 'customer@example.com' };
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(selectOne([{ order, user }]))
        .mockReturnValueOnce(selectOne([{ id: 'item-1' }]))
        .mockReturnValueOnce(selectOne([{ id: 'payment-1' }])),
    };
    const repository = new OrderRepository(db as never);
    await expect(repository.findById('order-1')).resolves.toEqual({
      ...order,
      user,
      items: [{ id: 'item-1' }],
      payment: { id: 'payment-1' },
    });
  });

  it('returns paginated orders with user filters', async () => {
    const rows = [
      {
        order: { id: 'order-1' },
        user: { name: 'Customer', email: 'customer@example.com' },
      },
    ];
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(paged(rows))
        .mockReturnValueOnce(selectOne([{ value: 3 }])),
    };
    const repository = new OrderRepository(db as never);
    await expect(
      repository.list({ page: 2, pageSize: 2 }, {
        status: 'PAID',
        name: 'Customer',
        email: 'example.com',
      } as never),
    ).resolves.toEqual({
      page: 2,
      pageSize: 2,
      totalElements: 3,
      totalPages: 2,
      content: [
        {
          id: 'order-1',
          user: { name: 'Customer', email: 'customer@example.com' },
        },
      ],
    });
  });

  it('cancels an order and its payment in one transaction', async () => {
    const order = { id: 'order-1', status: 'CANCELLED' };
    const orderUpdate = mutation([order]);
    const paymentUpdate = mutation([]);
    const tx = {
      update: vi
        .fn()
        .mockReturnValueOnce(orderUpdate)
        .mockReturnValueOnce(paymentUpdate),
    };
    const db = {
      transaction: vi.fn(
        async (callback: (executor: unknown) => Promise<unknown>) =>
          callback(tx),
      ),
    };
    const repository = new OrderRepository(db as never);
    await expect(repository.cancel('order-1')).resolves.toBe(order);
    expect(orderUpdate.set).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'CANCELLED' }),
    );
    expect(paymentUpdate.set).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'CANCELLED' }),
    );
  });

  it('updates tracking, address and Melhor Envio state', async () => {
    const updated = { id: 'order-1' };
    const db = {
      update: vi
        .fn()
        .mockReturnValueOnce(mutation([updated]))
        .mockReturnValueOnce(mutation([updated]))
        .mockReturnValueOnce(mutation([updated]))
        .mockReturnValueOnce(mutation([updated]))
        .mockReturnValueOnce(mutation([])),
    };
    const repository = new OrderRepository(db as never);
    await expect(
      repository.updateTrackingCode('order-1', 'BR123'),
    ).resolves.toBe(updated);
    await expect(
      repository.updateShippingAddress('order-1', { street: 'Rua' } as never),
    ).resolves.toBe(updated);
    await expect(
      repository.updateMelhorEnvioData('order-1', {
        orderId: 'me-1',
        status: 'posted',
        response: {},
      }),
    ).resolves.toBe(updated);
    await expect(repository.claimMelhorEnvioCart('order-1')).resolves.toBe(
      updated,
    );
    await expect(
      repository.markMelhorEnvioError('order-1'),
    ).resolves.toBeUndefined();
    expect(db.update).toHaveBeenCalledTimes(5);
  });
});
