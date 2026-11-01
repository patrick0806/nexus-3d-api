import { describe, expect, it, vi } from 'vitest';
import { OrdersService } from './orders.service';

describe('OrdersService', () => {
  it('delegates the requested period to the repository', async () => {
    const repository = { orders: vi.fn().mockResolvedValue({ total: 20 }) };

    await expect(
      new OrdersService(repository as never).execute({ days: 7 }),
    ).resolves.toEqual({ total: 20 });
    expect(repository.orders).toHaveBeenCalledWith(7);
  });
});
