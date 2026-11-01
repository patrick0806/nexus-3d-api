import { describe, expect, it, vi } from 'vitest';
import { GenerateThemeImageUrlService } from './generate.service';

describe('GenerateThemeImageUrlService', () => {
  it('uses the theme slug in the bucket key and persists the URL', async () => {
    const repository = {
      findById: vi
        .fn()
        .mockResolvedValue({ id: 'theme-1', slug: 'minimalista' }),
      update: vi.fn(),
    };
    const imageProvider = {
      createUploadUrl: vi
        .fn()
        .mockResolvedValue({
          key: 'DEV/Tema/minimalista.webp',
          fileUrl: 'https://cdn/Tema/minimalista.webp',
          uploadUrl: 'https://s3/upload',
          expiresIn: 600,
        }),
    };
    const service = new GenerateThemeImageUrlService(
      repository as never,
      imageProvider as never,
      { getEnv: () => 'DEVELOPMENT' } as never,
    );
    await expect(
      service.execute('theme-1', { contentType: 'image/webp' }),
    ).resolves.toMatchObject({ fileUrl: 'https://cdn/Tema/minimalista.webp' });
    expect(imageProvider.createUploadUrl).toHaveBeenCalledWith({
      key: 'DEV/Tema/minimalista.webp',
      contentType: 'image/webp',
    });
    expect(repository.update).toHaveBeenCalledWith('theme-1', {
      imageKey: 'DEV/Tema/minimalista.webp',
      imageUrl: 'https://cdn/Tema/minimalista.webp',
    });
  });
});
