import { describe, expect, it, vi } from 'vitest';
import { PendingPaymentsService } from './pendingPayments.service';

describe('PendingPaymentsService', () => {
  it('delegates the requested period to the repository', async () => {
    const repository = {
      pendingPayments: vi.fn().mockResolvedValue({ total: 3 }),
    };

    await expect(
      new PendingPaymentsService(repository as never).execute({ days: 7 }),
    ).resolves.toEqual({ total: 3 });
    expect(repository.pendingPayments).toHaveBeenCalledWith(7);
  });
});
