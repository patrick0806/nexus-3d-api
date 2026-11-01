import { describe, expect, it, vi } from 'vitest';
import { RevenueService } from './revenue.service';

describe('RevenueService', () => {
  it('loads the seven-day and thirty-day periods', async () => {
    const repository = {
      revenue: vi.fn().mockImplementation(async (days: number) => ({ days })),
    };

    await expect(
      new RevenueService(repository as never).execute(),
    ).resolves.toEqual({
      last7Days: { days: 7 },
      last30Days: { days: 30 },
    });
    expect(repository.revenue).toHaveBeenNthCalledWith(1, 7);
    expect(repository.revenue).toHaveBeenNthCalledWith(2, 30);
  });
});
