import { describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  send: vi.fn().mockResolvedValue(undefined),
  signedUrl: vi.fn().mockResolvedValue('https://signed.example.com/upload'),
}));

vi.mock('@aws-sdk/client-s3', () => ({
  S3Client: class {
    send = mocks.send;
  },
  PutObjectCommand: class {
    constructor(public input: unknown) {}
  },
  DeleteObjectCommand: class {
    constructor(public input: unknown) {}
  },
}));
vi.mock('@aws-sdk/s3-request-presigner', () => ({
  getSignedUrl: mocks.signedUrl,
}));

import { ImageProviderService } from './image.provider.service';

describe('ImageProviderService', () => {
  const env = {
    getS3: () => ({
      region: 'sa-east-1',
      accessKey: 'access',
      secretKey: 'secret',
      buket: 'bucket',
      publicUrl: 'https://cdn.example.com/',
      presignedUrlTtl: 600,
    }),
  };

  it('creates a presigned upload URL and public file URL', async () => {
    const provider = new ImageProviderService(env as never);

    await expect(
      provider.createUploadUrl({
        key: 'images/item.webp',
        contentType: 'image/webp',
      }),
    ).resolves.toEqual({
      key: 'images/item.webp',
      uploadUrl: 'https://signed.example.com/upload',
      expiresIn: 600,
      fileUrl: 'https://cdn.example.com/images/item.webp',
    });
    expect(mocks.signedUrl).toHaveBeenCalledWith(
      expect.anything(),
      expect.anything(),
      { expiresIn: 600 },
    );
  });

  it('deletes an object using its bucket and key', async () => {
    const provider = new ImageProviderService(env as never);

    await expect(
      provider.deleteObject('images/item.webp'),
    ).resolves.toBeUndefined();
    expect(mocks.send).toHaveBeenCalledWith(
      expect.objectContaining({
        input: { Bucket: 'bucket', Key: 'images/item.webp' },
      }),
    );
  });
});
