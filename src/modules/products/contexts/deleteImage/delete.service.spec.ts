import { describe, expect, it, vi } from 'vitest';
import { DeleteProductImageService } from './delete.service';

describe('DeleteProductImageService', () => {
  it('deletes an image from storage before deleting its database record', async () => {
    const tx = {};
    const db = {
      transaction: vi.fn(
        async (callback: (executor: unknown) => Promise<unknown>) =>
          callback(tx),
      ),
    };
    const image = {
      id: 'image-1',
      productId: 'product-1',
      key: 'DEV/images/product-1/image.webp',
    };
    const imageRepository = {
      findById: vi.fn().mockResolvedValue(image),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const imageProvider = {
      deleteObject: vi.fn().mockResolvedValue(undefined),
    };
    const service = new DeleteProductImageService(
      db as never,
      imageRepository as never,
      imageProvider as never,
    );
    await service.execute('product-1', 'image-1');
    expect(imageProvider.deleteObject).toHaveBeenCalledWith(image.key);
    expect(imageRepository.delete).toHaveBeenCalledWith(
      'product-1',
      'image-1',
      tx,
    );
  });

  it('rejects an image that does not belong to the product', async () => {
    const service = new DeleteProductImageService(
      { transaction: vi.fn() } as never,
      {
        findById: vi
          .fn()
          .mockResolvedValue({ id: 'image-1', productId: 'other-product' }),
      } as never,
      {} as never,
    );
    await expect(service.execute('product-1', 'image-1')).rejects.toMatchObject(
      { status: 404 },
    );
  });
});
