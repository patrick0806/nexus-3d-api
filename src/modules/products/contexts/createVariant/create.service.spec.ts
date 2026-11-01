import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CreateProductVariantService } from './create.service';

function makeService(overrides: Record<string, unknown> = {}) {
  const tx = {};
  const productRepository = {
    findById: vi
      .fn()
      .mockResolvedValue({
        id: 'product-1',
        name: 'Product',
        description: 'Description',
        sku: 'PRODUCT-1',
        variants: [],
      }),
    findBySku: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
  const variantRepository = {
    findBySku: vi.fn().mockResolvedValue(undefined),
    create: vi.fn().mockResolvedValue({ id: 'variant-1' }),
  };
  const db = {
    transaction: vi.fn(
      async (callback: (executor: unknown) => Promise<unknown>) => callback(tx),
    ),
  };
  return {
    service: new CreateProductVariantService(
      db as never,
      productRepository as never,
      variantRepository as never,
    ),
    tx,
    db,
    productRepository,
    variantRepository,
  };
}

describe('CreateProductVariantService', () => {
  it('creates a variant with a deterministic attribute SKU and normalized money', async () => {
    const mocks = makeService();
    await mocks.service.execute('product-1', {
      price: 79.9,
      stock: 4,
      discount: 5,
      discountType: 'PERCENTAGE',
      attributes: { size: 'M', color: 'Blue' },
    });
    expect(mocks.variantRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        sku: 'PRODUCT-1-COLOR-BLUE-SIZE-M',
        price: '79.90',
        discount: '5.00',
        attributes: { size: 'M', color: 'Blue' },
      }),
      mocks.tx,
    );
  });

  it('rejects a missing product and exhausted SKU attempts', async () => {
    const missing = makeService({
      findById: vi.fn().mockResolvedValue(undefined),
    });
    await expect(
      missing.service.execute('missing', { price: 10, stock: 1, discount: 0 }),
    ).rejects.toBeInstanceOf(NotFoundException);
    const conflict = makeService();
    conflict.productRepository.findBySku.mockResolvedValue({ id: 'existing' });
    conflict.variantRepository.findBySku.mockResolvedValue({ id: 'existing' });
    await expect(
      conflict.service.execute('product-1', {
        price: 10,
        stock: 1,
        discount: 0,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(conflict.db.transaction).not.toHaveBeenCalled();
  });
});
