import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UpdateProductService } from './update.service';

function makeService() {
  const tx = {};
  const productRepository = {
    findById: vi.fn().mockResolvedValue({ id: 'product-1' }),
    update: vi.fn(),
  };
  const categoryRepository = {
    findById: vi.fn().mockResolvedValue({ id: 'category-1' }),
  };
  const productCategoryRepository = { deleteAll: vi.fn(), create: vi.fn() };
  const db = {
    transaction: vi.fn(async (callback: (executor: unknown) => Promise<void>) =>
      callback(tx),
    ),
  };
  const service = new UpdateProductService(
    db as never,
    productRepository as never,
    categoryRepository as never,
    productCategoryRepository as never,
  );
  return {
    service,
    tx,
    db,
    productRepository,
    categoryRepository,
    productCategoryRepository,
  };
}

describe('UpdateProductService', () => {
  it('updates dimensions and replaces categories in one transaction', async () => {
    const mocks = makeService();
    await mocks.service.execute('product-1', {
      name: 'Updated',
      width: 12,
      height: 8,
      weight: 1.25,
      categoryIds: ['category-1', 'category-2'],
    });
    expect(mocks.productRepository.update).toHaveBeenCalledWith(
      'product-1',
      expect.objectContaining({
        name: 'Updated',
        width: '12.00',
        height: '8.00',
        weight: '1.250',
      }),
      mocks.tx,
    );
    expect(mocks.productCategoryRepository.deleteAll).toHaveBeenCalledWith(
      'product-1',
      mocks.tx,
    );
    expect(mocks.productCategoryRepository.create).toHaveBeenCalledTimes(2);
  });

  it('rejects missing products and invalid categories before opening a transaction', async () => {
    const missing = makeService();
    missing.productRepository.findById.mockResolvedValue(undefined);
    await expect(missing.service.execute('missing', {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
    const invalid = makeService();
    invalid.categoryRepository.findById.mockResolvedValue(undefined);
    await expect(
      invalid.service.execute('product-1', { categoryIds: ['missing'] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(invalid.db.transaction).not.toHaveBeenCalled();
  });

  it('updates all optional dimensions and removes categories when an empty list is supplied', async () => {
    const mocks = makeService();
    await mocks.service.execute('product-1', {
      width: 1,
      height: 2,
      length: 3,
      weight: 0.5,
      categoryIds: [],
    });
    expect(mocks.productRepository.update).toHaveBeenCalledWith(
      'product-1',
      expect.objectContaining({
        width: '1.00',
        height: '2.00',
        length: '3.00',
        weight: '0.500',
      }),
      mocks.tx,
    );
    expect(mocks.productCategoryRepository.deleteAll).toHaveBeenCalledWith(
      'product-1',
      mocks.tx,
    );
    expect(mocks.productCategoryRepository.create).not.toHaveBeenCalled();
  });
});
