import { describe, expect, it, vi } from 'vitest';
import { BestSellingProductService } from './bestSellingProduct.service';

describe('BestSellingProductService', () => {
  it('delegates the requested period to the repository', async () => {
    const repository = {
      bestSellingProduct: vi.fn().mockResolvedValue({ productId: 'product-1' }),
    };

    await expect(
      new BestSellingProductService(repository as never).execute({ days: 7 }),
    ).resolves.toEqual({ productId: 'product-1' });
    expect(repository.bestSellingProduct).toHaveBeenCalledWith(7);
  });
});
