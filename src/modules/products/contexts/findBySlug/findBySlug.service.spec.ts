import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { FindBySlugService } from './findBySlug.service';

const product = {
  id: 'product-1',
  name: 'Blue Shirt',
  slug: 'blue-shirt',
  status: 'ACTIVE',
  categories: [],
  variants: [],
  images: [],
};

describe('FindBySlugService', () => {
  it('returns the complete product and rejects missing products', async () => {
    const repository = { findBySlug: vi.fn().mockResolvedValue(product) };
    const service = new FindBySlugService(
      repository as never,
      { user: { role: 'ADMIN' } } as never,
    );

    await expect(service.execute(product.slug)).resolves.toBe(product);
    repository.findBySlug.mockResolvedValue(undefined);
    await expect(service.execute('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('hides archived products from anonymous users but allows admins to find them', async () => {
    const archivedProduct = { ...product, status: 'ARCHIVED' };
    const repository = {
      findBySlug: vi.fn().mockResolvedValue(archivedProduct),
    };
    const anonymousService = new FindBySlugService(
      repository as never,
      { user: null } as never,
    );
    const adminService = new FindBySlugService(
      repository as never,
      { user: { role: 'ADMIN' } } as never,
    );

    await expect(anonymousService.execute(product.slug)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    await expect(adminService.execute(product.slug)).resolves.toBe(
      archivedProduct,
    );
  });
});
