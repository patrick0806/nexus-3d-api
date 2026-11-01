import { describe, expect, it, vi } from 'vitest';
import { UsersRepository } from './user.repository';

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
function select<T>(result: T) {
  const query = { from: vi.fn(), where: vi.fn().mockResolvedValue(result) };
  query.from.mockReturnValue(query);
  return query;
}

describe('UsersRepository', () => {
  it('creates, finds and updates users', async () => {
    const user = { id: 'user-1', email: 'user@example.com', password: 'hash' };
    const db = {
      insert: vi.fn().mockReturnValue(mutation([user])),
      select: vi
        .fn()
        .mockReturnValueOnce(select([user]))
        .mockReturnValueOnce(select([user]))
        .mockReturnValueOnce(select([user])),
      update: vi.fn().mockReturnValue(mutation([user])),
    };
    const repository = new UsersRepository(db as never);
    await expect(
      repository.create({ email: user.email } as never),
    ).resolves.toBe(user);
    await expect(repository.findById('user-1')).resolves.toBe(user);
    await expect(repository.findByEmail(user.email)).resolves.toBe(user);
    await expect(repository.findCredentials(user.email)).resolves.toEqual({
      user,
      passwordHash: 'hash',
    });
    await expect(
      repository.update('user-1', { name: 'Updated' }),
    ).resolves.toBe(user);
    await expect(
      repository.updateEmail('user-1', 'new@example.com'),
    ).resolves.toBe(user);
  });

  it('lists users with pagination and hides password fields', async () => {
    const rows = [
      {
        id: 'user-1',
        name: 'User',
        email: 'user@example.com',
        role: 'USER',
        isActive: true,
      },
    ];
    const page = {
      from: vi.fn(),
      where: vi.fn(),
      limit: vi.fn(),
      offset: vi.fn().mockResolvedValue(rows),
    };
    page.from.mockReturnValue(page);
    page.where.mockReturnValue(page);
    page.limit.mockReturnValue(page);
    const total = select([{ value: 3 }]);
    const db = {
      select: vi.fn().mockReturnValueOnce(page).mockReturnValueOnce(total),
    };
    const repository = new UsersRepository(db as never);
    await expect(
      repository.list({ page: 2, pageSize: 2 }, {
        isActive: true,
        name: 'User',
        role: 'USER',
      } as never),
    ).resolves.toEqual({
      page: 2,
      pageSize: 2,
      totalElements: 3,
      totalPages: 2,
      content: rows,
    });
  });

  it('verifies emails only when identity and normalized address match', async () => {
    const user = { id: 'user-1', email: 'user@example.com' };
    const db = {
      select: vi.fn().mockReturnValue(select([user])),
      update: vi.fn().mockReturnValue(mutation([{ emailVerified: true }])),
    };
    const repository = new UsersRepository(db as never);
    await expect(
      repository.markEmailVerified('user-1', ' USER@EXAMPLE.COM '),
    ).resolves.toBe(true);
    db.select.mockReturnValue(
      select([{ ...user, email: 'other@example.com' }]),
    );
    db.update.mockReturnValue(mutation([{ emailVerified: false }]));
    await expect(
      repository.markEmailVerified('user-1', 'user@example.com'),
    ).resolves.toBe(false);
  });
});
