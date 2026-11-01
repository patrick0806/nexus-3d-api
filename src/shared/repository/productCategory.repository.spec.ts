import { describe, expect, it, vi } from 'vitest';
import { ProductCategoryRepository } from './productCategory.repository';

function mutation<T>(result: T) {
  const q = {
    values: vi.fn(),
    set: vi.fn(),
    where: vi.fn(),
    returning: vi.fn().mockResolvedValue(result),
  };
  q.values.mockReturnValue(q);
  q.set.mockReturnValue(q);
  q.where.mockReturnValue(q);
  return q;
}
describe('ProductCategoryRepository', () => {
  it('creates, updates and deletes product-category associations', async () => {
    const association = { productId: 'product-1', categoryId: 'category-1' };
    const db = {
      insert: vi.fn().mockReturnValue(mutation([association])),
      update: vi.fn().mockReturnValue(mutation([association])),
      delete: vi
        .fn()
        .mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
    };
    const repository = new ProductCategoryRepository(db as never);
    await expect(repository.create(association as never)).resolves.toBe(
      association,
    );
    await expect(
      repository.update('product-1', 'category-1', {}),
    ).resolves.toBe(association);
    await repository.delete('product-1', 'category-1');
    await repository.deleteAll('product-1');
    expect(db.delete).toHaveBeenCalledTimes(2);
  });

  it('lists associations with pagination', async () => {
    const page = {
      from: vi.fn(),
      where: vi.fn(),
      limit: vi.fn(),
      offset: vi
        .fn()
        .mockResolvedValue([
          { productId: 'product-1', categoryId: 'category-1' },
        ]),
    };
    page.from.mockReturnValue(page);
    page.where.mockReturnValue(page);
    page.limit.mockReturnValue(page);
    const count = {
      from: vi.fn(),
      where: vi.fn().mockResolvedValue([{ value: 1 }]),
    };
    count.from.mockReturnValue(count);
    const db = {
      select: vi.fn().mockReturnValueOnce(page).mockReturnValueOnce(count),
    };
    await expect(
      new ProductCategoryRepository(db as never).list(
        { page: 1, pageSize: 10 },
        { productId: 'product-1' },
      ),
    ).resolves.toMatchObject({ totalElements: 1, totalPages: 1 });
  });
});
