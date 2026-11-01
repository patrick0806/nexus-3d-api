import { describe, expect, it, vi } from 'vitest';
import { TopCategoryRevenueService } from './topCategoryRevenue.service';

describe('TopCategoryRevenueService', () => {
  it('delegates the requested period to the repository', async () => {
    const repository = {
      topCategoryRevenue: vi
        .fn()
        .mockResolvedValue({ categoryId: 'category-1' }),
    };

    await expect(
      new TopCategoryRevenueService(repository as never).execute({ days: 30 }),
    ).resolves.toEqual({ categoryId: 'category-1' });
    expect(repository.topCategoryRevenue).toHaveBeenCalledWith(30);
  });
});
