import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UpdateCategoryService } from './update.service';

const category = {
  id: 'category-1',
  name: 'Electronics',
  slug: 'electronics',
  isActive: true,
};

describe('UpdateCategoryService', () => {
  it('updates the category and checks the new slug for conflicts', async () => {
    const repository = {
      findBySlug: vi.fn().mockResolvedValue(undefined),
      update: vi.fn().mockResolvedValue(category),
    };
    const service = new UpdateCategoryService(repository as never);

    await service.execute('category-1', {
      name: 'Home Appliances',
      isActive: false,
    });
    expect(repository.update).toHaveBeenCalledWith('category-1', {
      name: 'Home Appliances',
      slug: 'home-appliances',
      isActive: false,
    });
  });

  it('allows the same category slug but rejects another category conflict', async () => {
    const repository = {
      findBySlug: vi.fn().mockResolvedValue(category),
      update: vi.fn().mockResolvedValue(category),
    };
    const service = new UpdateCategoryService(repository as never);
    await expect(
      service.execute('category-1', { name: 'Electronics' }),
    ).resolves.toBe(category);

    repository.findBySlug.mockResolvedValue({ ...category, id: 'category-2' });
    await expect(
      service.execute('category-1', { name: 'Electronics' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
