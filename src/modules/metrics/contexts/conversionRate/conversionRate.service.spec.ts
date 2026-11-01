import { describe, expect, it, vi } from 'vitest';
import { ConversionRateService } from './conversionRate.service';

describe('ConversionRateService', () => {
  it('delegates the requested period to the repository', async () => {
    const repository = {
      conversionRate: vi.fn().mockResolvedValue({ rate: 0.25 }),
    };

    await expect(
      new ConversionRateService(repository as never).execute({ days: 14 }),
    ).resolves.toEqual({ rate: 0.25 });
    expect(repository.conversionRate).toHaveBeenCalledWith(14);
  });
});
