import { describe, expect, it, vi } from 'vitest';
import { NewCustomersService } from './newCustomers.service';

describe('NewCustomersService', () => {
  it('delegates the requested period to the repository', async () => {
    const repository = {
      newCustomers: vi.fn().mockResolvedValue({ total: 12 }),
    };

    await expect(
      new NewCustomersService(repository as never).execute({ days: 30 }),
    ).resolves.toEqual({ total: 12 });
    expect(repository.newCustomers).toHaveBeenCalledWith(30);
  });
});
