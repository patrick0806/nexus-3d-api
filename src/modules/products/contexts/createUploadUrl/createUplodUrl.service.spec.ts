import { BadRequestException, ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CreateUploadUrlService } from './createUplodUrl.service';

function makeService(
  product: Record<string, unknown> | null = {
    id: 'product-1',
    variants: [{ id: 'variant-1' }],
  },
) {
  const imageProvider = {
    createUploadUrl: vi
      .fn()
      .mockResolvedValue({
        fileUrl: 'https://cdn/file.webp',
        uploadUrl: 'https://s3/upload',
        expiresIn: 300,
        key: 'DEV/images/product-1/file.webp',
      }),
  };
  const imageRepository = { findByKey: vi.fn().mockResolvedValue(undefined) };
  const productRepository = { findById: vi.fn().mockResolvedValue(product) };
  const env = { getEnv: vi.fn().mockReturnValue('development') };
  return {
    service: new CreateUploadUrlService(
      imageProvider as never,
      imageRepository as never,
      productRepository as never,
      env as never,
    ),
    imageProvider,
    imageRepository,
    productRepository,
  };
}

describe('CreateUploadUrlService', () => {
  it('creates an upload URL for a valid product and variant', async () => {
    const mocks = makeService();
    await expect(
      mocks.service.execute({
        productId: 'product-1',
        variantId: 'variant-1',
        fileName: 'foto çã!.webp',
        contentType: 'image/webp',
      }),
    ).resolves.toMatchObject({
      uploadUrl: 'https://s3/upload',
      expiresIn: 300,
    });
    expect(mocks.imageProvider.createUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        contentType: 'image/webp',
        key: expect.stringMatching(
          /^DEV\/images\/product-1\/.+-foto-ca-.webp$/,
        ),
      }),
    );
  });

  it('rejects missing products, invalid variants and duplicate keys', async () => {
    await expect(
      makeService(null).service.execute({
        productId: 'missing',
        fileName: 'file.webp',
        contentType: 'image/webp',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      makeService().service.execute({
        productId: 'product-1',
        variantId: 'other',
        fileName: 'file.webp',
        contentType: 'image/webp',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    const duplicate = makeService();
    duplicate.imageRepository.findByKey.mockResolvedValue({ id: 'image-1' });
    await expect(
      duplicate.service.execute({
        productId: 'product-1',
        fileName: 'file.webp',
        contentType: 'image/webp',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
