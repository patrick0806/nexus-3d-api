import { describe, expect, it, vi } from 'vitest';
import { DeleteProductVariantService } from './delete.service';

describe('DeleteProductVariantService', () => {
  it('deletes variant image objects before deleting the variant', async () => {
    const tx = {};
    const db = {
      transaction: vi.fn(
        async (callback: (executor: unknown) => Promise<unknown>) =>
          callback(tx),
      ),
    };
    const image = { key: 'DEV/images/product-1/image.webp' };
    const variantRepository = {
      findById: vi
        .fn()
        .mockResolvedValue({ id: 'variant-1', productId: 'product-1' }),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const imageRepository = {
      findAllByVariantId: vi.fn().mockResolvedValue([image]),
      deleteAllVariant: vi.fn().mockResolvedValue(undefined),
    };
    const imageProvider = {
      deleteObject: vi.fn().mockResolvedValue(undefined),
    };
    const service = new DeleteProductVariantService(
      db as never,
      variantRepository as never,
      imageRepository as never,
      imageProvider as never,
    );
    await service.execute('product-1', 'variant-1');
    expect(imageProvider.deleteObject).toHaveBeenCalledWith(image.key);
    expect(imageRepository.deleteAllVariant).toHaveBeenCalledWith(
      'variant-1',
      tx,
    );
    expect(variantRepository.delete).toHaveBeenCalledWith('variant-1', tx);
  });
});
