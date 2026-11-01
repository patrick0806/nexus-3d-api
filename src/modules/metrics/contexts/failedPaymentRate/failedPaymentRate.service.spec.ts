import { describe, expect, it, vi } from 'vitest';
import { FailedPaymentRateService } from './failedPaymentRate.service';

describe('FailedPaymentRateService', () => {
  it('delegates the requested period to the repository', async () => {
    const repository = {
      failedPaymentRate: vi.fn().mockResolvedValue({ rate: 0.1 }),
    };

    await expect(
      new FailedPaymentRateService(repository as never).execute({ days: 30 }),
    ).resolves.toEqual({ rate: 0.1 });
    expect(repository.failedPaymentRate).toHaveBeenCalledWith(30);
  });
});
