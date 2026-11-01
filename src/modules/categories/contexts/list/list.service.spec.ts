import { describe, expect, it, vi } from 'vitest';
import { ListService } from './list.service';

describe('ListService', () => {
  it('forces inactive-category filtering for non-admin users', async () => {
    const repository = {
      list: vi.fn().mockResolvedValue({ page: 1, pageSize: 10, content: [] }),
    };
    const service = new ListService(
      repository as never,
      { user: { role: 'USER' } } as never,
    );

    await service.execute({ page: 1, pageSize: 10, isActive: false, name: '' });
    expect(repository.list).toHaveBeenCalledWith(
      { page: 1, pageSize: 10 },
      { isActive: true, name: '' },
    );
  });

  it('preserves admin filters', async () => {
    const repository = {
      list: vi.fn().mockResolvedValue({ page: 1, pageSize: 10, content: [] }),
    };
    const service = new ListService(
      repository as never,
      { user: { role: 'ADMIN' } } as never,
    );
    await service.execute({
      page: 1,
      pageSize: 10,
      isActive: false,
      name: 'Electronics',
    });
    expect(repository.list).toHaveBeenCalledWith(
      { page: 1, pageSize: 10 },
      { isActive: false, name: 'Electronics' },
    );
  });
});
