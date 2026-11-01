import { ConflictException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CreateCategoryService } from './create.service';

const category = {
  id: 'category-1',
  name: 'Electronics',
  slug: 'electronics',
  isActive: true,
};

describe('CreateCategoryService', () => {
  it('creates a category with a generated slug', async () => {
    const repository = {
      findBySlug: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue(category),
    };
    const service = new CreateCategoryService(repository as never);

    await expect(
      service.execute({ name: 'Electronics', isActive: true }),
    ).resolves.toBe(category);
    expect(repository.create).toHaveBeenCalledWith({
      name: 'Electronics',
      slug: 'electronics',
      isActive: true,
    });
  });

  it('rejects duplicate category slugs', async () => {
    const repository = {
      findBySlug: vi.fn().mockResolvedValue(category),
      create: vi.fn(),
    };
    const service = new CreateCategoryService(repository as never);

    await expect(
      service.execute({ name: 'Electronics', isActive: true }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
