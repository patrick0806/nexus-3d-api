import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { DeleteCategoryService } from './delete.service';

const category = { id: 'category-1' };

describe('DeleteCategoryService', () => {
  it('deletes only an existing category without products', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(category),
      countProducts: vi.fn().mockResolvedValue(0),
      delete: vi.fn().mockResolvedValue(undefined),
    };
    const service = new DeleteCategoryService(repository as never);

    await service.execute('category-1');
    expect(repository.delete).toHaveBeenCalledWith('category-1');
  });

  it('rejects missing or associated categories', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(undefined),
      countProducts: vi.fn(),
      delete: vi.fn(),
    };
    const service = new DeleteCategoryService(repository as never);
    await expect(service.execute('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );

    repository.findById.mockResolvedValue(category);
    repository.countProducts.mockResolvedValue(1);
    await expect(service.execute(category.id)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(repository.delete).not.toHaveBeenCalled();
  });
});
