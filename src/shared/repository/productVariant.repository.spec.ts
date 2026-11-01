import { describe, expect, it, vi } from 'vitest';
import { ProductVariantRepository } from './productVariant.repository';

function chain<T>(result: T) {
  const query = {
    values: vi.fn(),
    set: vi.fn(),
    where: vi.fn(),
    from: vi.fn(),
    limit: vi.fn(),
    offset: vi.fn(),
    returning: vi.fn().mockResolvedValue(result),
  };
  query.values.mockReturnValue(query);
  query.set.mockReturnValue(query);
  query.where.mockReturnValue(query);
  query.from.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  query.offset.mockResolvedValue(result);
  return query;
}

function selectChain<T>(result: T) {
  const query = { from: vi.fn(), where: vi.fn() };
  query.from.mockReturnValue(query);
  query.where.mockResolvedValue(result);
  return query;
}

describe('ProductVariantRepository', () => {
  it('creates, finds and updates variants', async () => {
    const db = {
      insert: vi.fn().mockReturnValue(chain([{ id: 'variant-1' }])),
      select: vi
        .fn()
        .mockReturnValueOnce(selectChain([{ id: 'variant-1', sku: 'SKU-1' }]))
        .mockReturnValueOnce(selectChain([{ id: 'variant-1', sku: 'SKU-1' }])),
      update: vi
        .fn()
        .mockReturnValue(chain([{ id: 'variant-1', price: '10.00' }])),
    };
    const repository = new ProductVariantRepository(db as never);
    await expect(
      repository.create({ productId: 'product-1' } as never),
    ).resolves.toEqual({ id: 'variant-1' });
    await expect(repository.findById('variant-1')).resolves.toMatchObject({
      id: 'variant-1',
    });
    await expect(repository.findBySku('SKU-1')).resolves.toMatchObject({
      sku: 'SKU-1',
    });
    await expect(
      repository.update('variant-1', { price: '10.00' } as never),
    ).resolves.toMatchObject({ price: '10.00' });
  });

  it('returns paginated variants with total pages', async () => {
    const rows = [{ id: 'variant-1' }];
    const listQuery = chain(rows);
    const countQuery = selectChain([{ value: 3 }]);
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(listQuery)
        .mockReturnValueOnce(countQuery),
    };
    const repository = new ProductVariantRepository(db as never);
    await expect(
      repository.list({ page: 2, pageSize: 2 }, {
        productId: 'product-1',
        status: 'ACTIVE',
      } as never),
    ).resolves.toEqual({
      page: 2,
      pageSize: 2,
      totalElements: 3,
      totalPages: 2,
      content: rows,
    });
  });

  it('deletes one variant or all variants for a product', async () => {
    const query = chain([]);
    const db = { delete: vi.fn().mockReturnValue(query) };
    const repository = new ProductVariantRepository(db as never);
    await repository.delete('variant-1');
    await repository.deleteAll('product-1');
    expect(db.delete).toHaveBeenCalledTimes(2);
    expect(query.where).toHaveBeenCalledTimes(2);
  });
});
