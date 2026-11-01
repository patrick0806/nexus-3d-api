import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { OrderProductImagesService } from './order.service';

const image = {
  id: 'image-1',
  productId: 'product-1',
  variantId: 'variant-1',
  key: 'image.webp',
};
function makeDb() {
  const tx = {};
  return {
    tx,
    db: {
      transaction: vi.fn(
        async (callback: (executor: unknown) => Promise<unknown>) =>
          callback(tx),
      ),
    },
  };
}

describe('OrderProductImagesService', () => {
  it('orders product-level images in a transaction', async () => {
    const { db, tx } = makeDb();
    const productRepository = {
      findById: vi
        .fn()
        .mockResolvedValue({
          id: 'product-1',
          variants: [{ id: 'variant-1' }],
        }),
    };
    const imageRepository = {
      findAllByProductId: vi.fn().mockResolvedValue([
        { ...image, id: 'image-1', variantId: null },
        { ...image, id: 'image-2', variantId: null },
        { ...image, id: 'variant-image' },
      ]),
      updatePositions: vi.fn().mockResolvedValue([]),
    };
    const service = new OrderProductImagesService(
      db as never,
      productRepository as never,
      imageRepository as never,
    );
    await service.execute('product-1', {
      images: [
        { id: 'image-2', position: 0 },
        { id: 'image-1', position: 1 },
      ],
    });
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(imageRepository.updatePositions).toHaveBeenCalledWith(
      [
        { id: 'image-2', position: 0 },
        { id: 'image-1', position: 1 },
      ],
      tx,
    );
  });

  it('orders only images belonging to the selected variant', async () => {
    const { db, tx } = makeDb();
    const productRepository = {
      findById: vi
        .fn()
        .mockResolvedValue({
          id: 'product-1',
          variants: [{ id: 'variant-1' }],
        }),
    };
    const imageRepository = {
      findAllByProductId: vi.fn().mockResolvedValue([{ ...image }]),
      updatePositions: vi.fn().mockResolvedValue([]),
    };
    const service = new OrderProductImagesService(
      db as never,
      productRepository as never,
      imageRepository as never,
    );
    await service.execute('product-1', {
      variantId: 'variant-1',
      images: [{ id: 'image-1', position: 3 }],
    });
    expect(imageRepository.updatePositions).toHaveBeenCalledWith(
      [{ id: 'image-1', position: 3 }],
      tx,
    );
  });

  it('rejects images outside the requested scope before opening a transaction', async () => {
    const { db } = makeDb();
    const productRepository = {
      findById: vi
        .fn()
        .mockResolvedValue({
          id: 'product-1',
          variants: [{ id: 'variant-1' }],
        }),
    };
    const imageRepository = {
      findAllByProductId: vi
        .fn()
        .mockResolvedValue([{ ...image, id: 'variant-image' }]),
      updatePositions: vi.fn(),
    };
    const service = new OrderProductImagesService(
      db as never,
      productRepository as never,
      imageRepository as never,
    );
    await expect(
      service.execute('product-1', {
        images: [{ id: 'variant-image', position: 0 }],
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('rejects missing products, variants and images outside the selected scope', async () => {
    const productRepository = {
      findById: vi.fn().mockResolvedValue(undefined),
    };
    const imageRepository = { findAllByProductId: vi.fn() };
    const service = new OrderProductImagesService(
      { transaction: vi.fn() } as never,
      productRepository as never,
      imageRepository as never,
    );
    await expect(
      service.execute('missing', { images: [] }),
    ).rejects.toMatchObject({ status: 404 });

    productRepository.findById.mockResolvedValue({
      variants: [{ id: 'variant-1' }],
    });
    await expect(
      service.execute('product-1', { variantId: 'missing', images: [] }),
    ).rejects.toMatchObject({ status: 404 });
    imageRepository.findAllByProductId.mockResolvedValue([
      { id: 'image-1', variantId: null },
    ]);
    await expect(
      service.execute('product-1', {
        images: [{ id: 'missing', position: 1 }],
      }),
    ).rejects.toMatchObject({ status: 404 });
  });
});
