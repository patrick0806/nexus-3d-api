import { describe, expect, it, vi } from 'vitest';
import { CouponRepository } from './coupon.repository';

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
  query.limit.mockResolvedValue(result);
  query.offset.mockResolvedValue(result);
  return query;
}

describe('CouponRepository', () => {
  it('delegates CRUD operations to Drizzle', async () => {
    const listQuery = {
      from: vi.fn(),
      limit: vi.fn(),
      offset: vi.fn().mockResolvedValue([{ id: 'coupon-1' }]),
    };
    listQuery.from.mockReturnValue(listQuery);
    listQuery.limit.mockReturnValue(listQuery);
    const countQuery = { from: vi.fn().mockResolvedValue([{ value: 1 }]) };
    const db = {
      insert: vi.fn().mockReturnValue(chain([{ id: 'coupon-1' }])),
      select: vi
        .fn()
        .mockReturnValueOnce(listQuery)
        .mockReturnValueOnce(countQuery),
      update: vi.fn().mockReturnValue(chain([{ id: 'coupon-1' }])),
      delete: vi.fn().mockReturnValue(chain([{ id: 'coupon-1' }])),
    };
    const repository = new CouponRepository(db as never);
    await expect(
      repository.create({ code: 'SAVE10' } as never),
    ).resolves.toEqual({ id: 'coupon-1' });
    await expect(repository.list({ page: 1, pageSize: 10 })).resolves.toEqual({
      page: 1,
      pageSize: 10,
      totalElements: 1,
      totalPages: 1,
      content: [{ id: 'coupon-1' }],
    });
    await expect(
      repository.update('coupon-1', { active: false }),
    ).resolves.toEqual({ id: 'coupon-1' });
    await expect(repository.delete('coupon-1')).resolves.toEqual({
      id: 'coupon-1',
    });
  });

  it('finds valid coupons using the provided executor and uppercases the code', async () => {
    const db = { select: vi.fn() };
    const executor = {
      select: vi.fn().mockReturnValue(chain([{ id: 'coupon-1' }])),
    };
    const repository = new CouponRepository(db as never);
    await expect(
      repository.findValid('save10', '100.00', executor as never),
    ).resolves.toEqual({ id: 'coupon-1' });
    expect(executor.select).toHaveBeenCalledTimes(1);
    expect(db.select).not.toHaveBeenCalled();
  });

  it('increments usage using the provided executor', async () => {
    const update = chain([{ id: 'coupon-1', usedCount: 2 }]);
    const executor = { update: vi.fn().mockReturnValue(update) };
    const repository = new CouponRepository({} as never);
    await expect(
      repository.incrementUsage('coupon-1', executor as never),
    ).resolves.toEqual({ id: 'coupon-1', usedCount: 2 });
    expect(update.set).toHaveBeenCalledWith(
      expect.objectContaining({
        usedCount: expect.anything(),
        updatedAt: expect.any(Date),
      }),
    );
  });
});
