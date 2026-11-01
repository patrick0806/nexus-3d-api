import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CreateProductImageService } from './create.service';

const image = {
  id: 'image-1',
  productId: 'product-1',
  variantId: 'variant-1',
  url: 'https://cdn.example.com/image.webp',
  key: 'DEV/images/product-1/image.webp',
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

describe('CreateProductImageService', () => {
  it('saves an image associated with a valid product variant in a transaction', async () => {
    const { db, tx } = makeDb();
    const imageRepository = {
      findByKey: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(image),
    };
    const productRepository = {
      findById: vi
        .fn()
        .mockResolvedValue({
          id: 'product-1',
          variants: [{ id: 'variant-1' }],
        }),
    };
    const service = new CreateProductImageService(
      db as never,
      productRepository as never,
      imageRepository as never,
    );
    await service.execute('product-1', {
      key: image.key,
      url: image.url,
      variantId: image.variantId,
      position: 0,
    });
    expect(db.transaction).toHaveBeenCalledTimes(1);
    expect(imageRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 'product-1',
        variantId: 'variant-1',
        key: image.key,
      }),
      tx,
    );
  });

  it('rejects an image for a variant from another product', async () => {
    const { db } = makeDb();
    const service = new CreateProductImageService(
      db as never,
      {
        findById: vi.fn().mockResolvedValue({ id: 'product-1', variants: [] }),
      } as never,
      { findByKey: vi.fn() } as never,
    );
    await expect(
      service.execute('product-1', {
        key: image.key,
        url: image.url,
        variantId: 'other-variant',
        position: 0,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(db.transaction).not.toHaveBeenCalled();
  });

  it('rejects missing products and duplicate image keys', async () => {
    const productRepository = {
      findById: vi.fn().mockResolvedValue(undefined),
    };
    const imageRepository = { findByKey: vi.fn() };
    const service = new CreateProductImageService(
      { transaction: vi.fn() } as never,
      productRepository as never,
      imageRepository as never,
    );
    await expect(
      service.execute('missing', {
        key: 'image-key',
        url: 'url',
        position: 0,
      } as never),
    ).rejects.toMatchObject({ status: 404 });

    productRepository.findById.mockResolvedValue({ variants: [] });
    imageRepository.findByKey.mockResolvedValue({ id: 'image-1' });
    await expect(
      service.execute('product-1', {
        key: 'image-key',
        url: 'url',
        position: 0,
      } as never),
    ).rejects.toMatchObject({ status: 409 });
  });
});
