import { describe, expect, it, vi } from 'vitest';
import { CouponsUsedService } from './couponsUsed.service';

describe('CouponsUsedService', () => {
  it('delegates the requested period to the repository', async () => {
    const repository = { couponsUsed: vi.fn().mockResolvedValue({ total: 5 }) };

    await expect(
      new CouponsUsedService(repository as never).execute({ days: 30 }),
    ).resolves.toEqual({ total: 5 });
    expect(repository.couponsUsed).toHaveBeenCalledWith(30);
  });
});
