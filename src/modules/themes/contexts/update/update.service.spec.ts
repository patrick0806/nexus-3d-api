import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UpdateThemeService } from './update.service';

describe('UpdateThemeService', () => {
  it('updates the name, slug and active state', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue({ id: 'theme-1' }),
      findBySlug: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue({ id: 'theme-1' }),
    };
    await new UpdateThemeService(repository as never).execute('theme-1', {
      name: 'Industrial',
      isActive: false,
    });
    expect(repository.update).toHaveBeenCalledWith('theme-1', {
      name: 'Industrial',
      slug: 'industrial',
      isActive: false,
    });
  });

  it('rejects missing and conflicting themes', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(undefined),
      findBySlug: vi.fn(),
      update: vi.fn(),
    };
    await expect(
      new UpdateThemeService(repository as never).execute('missing', {
        name: 'Industrial',
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
    repository.findById.mockResolvedValue({ id: 'theme-1' });
    repository.findBySlug.mockResolvedValue({ id: 'theme-2' });
    await expect(
      new UpdateThemeService(repository as never).execute('theme-1', {
        name: 'Industrial',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
