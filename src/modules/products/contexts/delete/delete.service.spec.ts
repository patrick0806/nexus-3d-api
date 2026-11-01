import { describe, expect, it, vi } from 'vitest';
import { DeleteProductService } from './delete.service';

describe('DeleteProductService', () => {
  it('deletes all product image objects before deleting the product', async () => {
    const tx = {};
    const db = {
      transaction: vi.fn(
        async (callback: (executor: unknown) => Promise<unknown>) =>
          callback(tx),
      ),
    };
    const image = { key: 'DEV/images/product-1/image.webp' };
    const productRepository = {
      findById: vi.fn().mockResolvedValue({ id: 'product-1' }),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const imageRepository = {
      findAllByProductId: vi.fn().mockResolvedValue([image, { key: null }]),
    };
    const imageProvider = {
      deleteObject: vi.fn().mockResolvedValue(undefined),
    };
    const service = new DeleteProductService(
      db as never,
      productRepository as never,
      imageRepository as never,
      imageProvider as never,
    );
    await service.execute('product-1');
    expect(imageProvider.deleteObject).toHaveBeenCalledWith(image.key);
    expect(productRepository.delete).toHaveBeenCalledWith('product-1', tx);
  });

  it('rejects a missing product', async () => {
    const service = new DeleteProductService(
      { transaction: vi.fn() } as never,
      { findById: vi.fn().mockResolvedValue(undefined) } as never,
      {} as never,
      {} as never,
    );
    await expect(service.execute('missing')).rejects.toMatchObject({
      status: 404,
    });
  });
});
