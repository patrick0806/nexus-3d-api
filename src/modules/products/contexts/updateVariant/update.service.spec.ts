import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UpdateProductVariantService } from './update.service';

describe('UpdateProductVariantService', () => {
  it('normalizes price and discount while preserving other fields', async () => {
    const repository = {
      findById: vi
        .fn()
        .mockResolvedValue({ id: 'variant-1', productId: 'product-1' }),
      update: vi.fn().mockResolvedValue({ id: 'variant-1' }),
    };
    await new UpdateProductVariantService(repository as never).execute(
      'product-1',
      'variant-1',
      { price: 59.9, discount: 12.5, discountType: 'PERCENTAGE', stock: 5 },
    );
    expect(repository.update).toHaveBeenCalledWith('variant-1', {
      discountType: 'PERCENTAGE',
      stock: 5,
      price: '59.90',
      discount: '12.50',
    });
  });

  it('rejects variants outside the product and missing updates', async () => {
    const repository = {
      findById: vi
        .fn()
        .mockResolvedValue({ id: 'variant-1', productId: 'other-product' }),
      update: vi.fn(),
    };
    const service = new UpdateProductVariantService(repository as never);
    await expect(
      service.execute('product-1', 'variant-1', {}),
    ).rejects.toBeInstanceOf(NotFoundException);
    repository.findById.mockResolvedValue({
      id: 'variant-1',
      productId: 'product-1',
    });
    repository.update.mockResolvedValue(undefined);
    await expect(
      service.execute('product-1', 'variant-1', {}),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
