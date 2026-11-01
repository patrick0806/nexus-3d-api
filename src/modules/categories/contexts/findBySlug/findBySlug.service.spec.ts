import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { FindBySlugService } from './findBySlug.service';

const category = { id: 'category-1', slug: 'electronics', isActive: true };

describe('FindBySlugService', () => {
  it('returns a category by slug and rejects missing categories', async () => {
    const repository = { findBySlug: vi.fn().mockResolvedValue(category) };
    const service = new FindBySlugService(
      repository as never,
      { user: { role: 'ADMIN' } } as never,
    );
    await expect(service.execute('electronics')).resolves.toBe(category);

    repository.findBySlug.mockResolvedValue(undefined);
    await expect(service.execute('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('hides inactive categories from non-admin users', async () => {
    const repository = {
      findBySlug: vi.fn().mockResolvedValue({ ...category, isActive: false }),
    };
    const service = new FindBySlugService(
      repository as never,
      { user: { role: 'USER' } } as never,
    );
    await expect(service.execute('electronics')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
