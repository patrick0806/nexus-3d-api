import { describe, expect, it, vi } from 'vitest';
import { ProductImageRepository } from './productImage.repository';

function mutation<T>(result: T) {
  const q = {
    values: vi.fn(),
    set: vi.fn(),
    where: vi.fn(),
    returning: vi.fn().mockResolvedValue(result),
  };
  q.values.mockReturnValue(q);
  q.set.mockReturnValue(q);
  q.where.mockReturnValue(q);
  return q;
}
function select<T>(result: T) {
  const q = { from: vi.fn(), where: vi.fn().mockResolvedValue(result) };
  q.from.mockReturnValue(q);
  return q;
}

describe('ProductImageRepository', () => {
  it('creates and finds images by key, id, product and variant', async () => {
    const image = {
      id: 'image-1',
      productId: 'product-1',
      variantId: 'variant-1',
      key: 'image.webp',
    };
    const db = {
      insert: vi.fn().mockReturnValue(mutation([image])),
      select: vi.fn().mockReturnValue(select([image])),
    };
    const repository = new ProductImageRepository(db as never);
    await expect(repository.create(image as never)).resolves.toBe(image);
    await expect(repository.findByKey('image.webp')).resolves.toBe(image);
    await expect(repository.findById('image-1')).resolves.toBe(image);
    await expect(repository.findAllByProductId('product-1')).resolves.toEqual([
      image,
    ]);
    await expect(repository.findAllByVariantId('variant-1')).resolves.toEqual([
      image,
    ]);
  });

  it('updates positions and deletes images through the provided executor', async () => {
    const updated = { id: 'image-1', position: 2 };
    const executor = {
      update: vi.fn().mockReturnValue(mutation([updated])),
      delete: vi
        .fn()
        .mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
    };
    const repository = new ProductImageRepository({} as never);
    await expect(
      repository.updatePositions(
        [{ id: 'image-1', position: 2 }],
        executor as never,
      ),
    ).resolves.toEqual([updated]);
    await repository.delete('product-1', 'image-1', executor as never);
    await repository.deleteVariationImage(
      'variant-1',
      'image-1',
      executor as never,
    );
    await repository.deleteAll('product-1', executor as never);
    await repository.deleteAllVariant('variant-1', executor as never);
    expect(executor.delete).toHaveBeenCalledTimes(4);
  });
});
