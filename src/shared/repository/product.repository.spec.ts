import { describe, expect, it, vi } from 'vitest';
import { ProductRepository } from './product.repository';

function mutation<T>(result: T) {
  const query = {
    values: vi.fn(),
    set: vi.fn(),
    where: vi.fn(),
    returning: vi.fn().mockResolvedValue(result),
  };
  query.values.mockReturnValue(query);
  query.set.mockReturnValue(query);
  query.where.mockReturnValue(query);
  return query;
}

function countQuery(result: unknown[]) {
  const query = {
    from: vi.fn(),
    innerJoin: vi.fn(),
    where: vi.fn().mockResolvedValue(result),
  };
  query.from.mockReturnValue(query);
  query.innerJoin.mockReturnValue(query);
  return query;
}

describe('ProductRepository', () => {
  it('creates, finds by SKU, updates and deletes products', async () => {
    const product = { id: 'product-1', sku: 'SKU-1' };
    const db = {
      insert: vi.fn().mockReturnValue(mutation([product])),
      select: vi.fn().mockReturnValue({
        from: vi
          .fn()
          .mockReturnValue({ where: vi.fn().mockResolvedValue([product]) }),
      }),
      update: vi.fn().mockReturnValue(mutation([product])),
      delete: vi
        .fn()
        .mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
      query: {
        products: {
          findFirst: vi.fn().mockResolvedValue(product),
          findMany: vi.fn(),
        },
      },
    };
    const repository = new ProductRepository(db as never);
    await expect(repository.create({ name: 'Product' } as never)).resolves.toBe(
      product,
    );
    await expect(repository.findBySku('SKU-1')).resolves.toBe(product);
    await expect(repository.findById('product-1')).resolves.toBe(product);
    await expect(repository.findBySlug('product')).resolves.toBe(product);
    await expect(
      repository.update('product-1', { name: 'Updated' } as never),
    ).resolves.toBe(product);
    await expect(repository.delete('product-1')).resolves.toBeUndefined();
  });

  it('lists products with pagination and relation filters', async () => {
    const rows = [{ id: 'product-1' }];
    const findMany = vi.fn().mockResolvedValue(rows);
    const db = {
      query: { products: { findMany } },
      select: vi.fn().mockReturnValue(countQuery([{ value: 5 }])),
    };
    const repository = new ProductRepository(db as never);
    await expect(
      repository.list({ page: 2, pageSize: 2 }, {
        name: 'shirt',
        status: 'ACTIVE',
        categoryId: 'category-1',
        themeId: 'theme-1',
      } as never),
    ).resolves.toEqual({
      page: 2,
      pageSize: 2,
      totalElements: 5,
      totalPages: 3,
      content: rows,
    });
    expect(findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          name: { ilike: '%shirt%' },
          status: { eq: 'ACTIVE' },
          categories: { id: { eq: 'category-1' } },
          theme: { id: { eq: 'theme-1' } },
        }),
        limit: 2,
        offset: 2,
      }),
    );
  });
});
