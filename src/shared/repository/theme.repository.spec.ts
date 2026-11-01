import { describe, expect, it, vi } from 'vitest';
import { ThemeRepository } from './theme.repository';

function page<T>(rows: T[]) {
  const query = {
    from: vi.fn(),
    where: vi.fn(),
    limit: vi.fn(),
    offset: vi.fn().mockResolvedValue(rows),
  };
  query.from.mockReturnValue(query);
  query.where.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  return query;
}

describe('ThemeRepository', () => {
  it('lists themes with pagination metadata', async () => {
    const rows = [{ id: 'theme-1' }];
    const countQuery = {
      from: vi.fn(),
      where: vi.fn().mockResolvedValue([{ value: 3 }]),
    };
    countQuery.from.mockReturnValue(countQuery);
    const db = {
      select: vi
        .fn()
        .mockReturnValueOnce(page(rows))
        .mockReturnValueOnce(countQuery),
    };
    await expect(
      new ThemeRepository(db as never).list(
        { page: 2, pageSize: 2 },
        { isActive: true },
      ),
    ).resolves.toEqual({
      page: 2,
      pageSize: 2,
      totalElements: 3,
      totalPages: 2,
      content: rows,
    });
  });

  it('delegates theme CRUD operations', async () => {
    const mutation = {
      values: vi.fn(),
      set: vi.fn(),
      where: vi.fn(),
      returning: vi.fn().mockResolvedValue([{ id: 'theme-1' }]),
    };
    mutation.values.mockReturnValue(mutation);
    mutation.set.mockReturnValue(mutation);
    mutation.where.mockReturnValue(mutation);
    const db = {
      insert: vi.fn().mockReturnValue(mutation),
      update: vi.fn().mockReturnValue(mutation),
      delete: vi.fn().mockReturnValue(mutation),
    };
    const repository = new ThemeRepository(db as never);
    await expect(
      repository.create({ name: 'Theme', slug: 'theme' } as never),
    ).resolves.toEqual({ id: 'theme-1' });
    await expect(
      repository.update('theme-1', { name: 'Updated' }),
    ).resolves.toEqual({ id: 'theme-1' });
    await expect(repository.delete('theme-1')).resolves.toBeUndefined();
  });
});
