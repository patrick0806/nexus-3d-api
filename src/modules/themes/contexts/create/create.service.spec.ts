import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CreateThemeService } from './create.service';

describe('CreateThemeService', () => {
  it('creates a theme with a slug and empty image fields', async () => {
    const theme = { id: 'theme-1', slug: 'minimalista' };
    const repository = {
      findBySlug: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(theme),
    };
    await expect(
      new CreateThemeService(repository as never).execute({
        name: 'Minimalista',
        isActive: true,
      }),
    ).resolves.toBe(theme);
    expect(repository.create).toHaveBeenCalledWith({
      name: 'Minimalista',
      slug: 'minimalista',
      isActive: true,
      imageUrl: null,
      imageKey: null,
    });
  });

  it('rejects duplicate slugs', async () => {
    const repository = {
      findBySlug: vi.fn().mockResolvedValue({ id: 'theme-1' }),
      create: vi.fn(),
    };
    await expect(
      new CreateThemeService(repository as never).execute({
        name: 'Minimalista',
        isActive: true,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
