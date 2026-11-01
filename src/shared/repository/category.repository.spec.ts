import { describe, expect, it, vi } from 'vitest';
import { CategoryRepository } from './category.repository';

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
function select<T>(result: T) {
  const q = { from: vi.fn(), where: vi.fn().mockResolvedValue(result) };
  q.from.mockReturnValue(q);
  return q;
}

describe('CategoryRepository', () => {
  it('finds, creates, updates and deletes categories', async () => {
    const category = { id: 'category-1', slug: 'electronics' };
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(select([category]))
        .mockReturnValueOnce(select([category])),
      insert: vi.fn().mockReturnValue(mutation([category])),
      update: vi.fn().mockReturnValue(mutation([category])),
      delete: vi
        .fn()
        .mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }),
    };
    const repository = new CategoryRepository(db as never);
    await expect(repository.findById('category-1')).resolves.toBe(category);
    await expect(repository.findBySlug('electronics')).resolves.toBe(category);
    await expect(
      repository.create({ slug: 'electronics' } as never),
    ).resolves.toBe(category);
    await expect(
      repository.update('category-1', { name: 'Updated' }),
    ).resolves.toBe(category);
    await expect(repository.delete('category-1')).resolves.toBeUndefined();
  });

  it('counts product associations and paginates categories', async () => {
    const page = {
      from: vi.fn(),
      where: vi.fn(),
      limit: vi.fn(),
      offset: vi.fn().mockResolvedValue([{ id: 'category-1' }]),
    };
    page.from.mockReturnValue(page);
    page.where.mockReturnValue(page);
    page.limit.mockReturnValue(page);
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(select([{ value: 2 }]))
        .mockReturnValueOnce(page)
        .mockReturnValueOnce(select([{ value: 3 }])),
    };
    const repository = new CategoryRepository(db as never);
    await expect(repository.countProducts('category-1')).resolves.toBe(2);
    await expect(
      repository.list(
        { page: 1, pageSize: 2 },
        { isActive: true, name: 'Elec' },
      ),
    ).resolves.toMatchObject({
      totalElements: 3,
      totalPages: 2,
      content: [{ id: 'category-1' }],
    });
  });
});
