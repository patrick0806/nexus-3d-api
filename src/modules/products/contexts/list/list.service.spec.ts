import { describe, expect, it, vi } from 'vitest';
import { ListProductService } from './list.service';

describe('ListProductService', () => {
  it('forces ACTIVE status for non-admin users', async () => {
    const repository = { list: vi.fn().mockResolvedValue({ content: [] }) };
    const service = new ListProductService(
      repository as never,
      { user: { role: 'USER' } } as never,
    );
    await service.execute({ page: 1, pageSize: 10, status: 'ARCHIVED' });
    expect(repository.list).toHaveBeenCalledWith(
      { page: 1, pageSize: 10 },
      {
        name: undefined,
        status: 'ACTIVE',
        categoryId: undefined,
        themeId: undefined,
      },
      'ACTIVE',
    );
  });

  it('preserves status filters for admins', async () => {
    const repository = { list: vi.fn().mockResolvedValue({ content: [] }) };
    const service = new ListProductService(
      repository as never,
      { user: { role: 'ADMIN' } } as never,
    );
    await service.execute({
      page: 1,
      pageSize: 10,
      name: 'shirt',
      status: 'ARCHIVED',
      categoryId: 'category-1',
      themeId: 'theme-1',
    });
    expect(repository.list).toHaveBeenCalledWith(
      { page: 1, pageSize: 10 },
      {
        name: 'shirt',
        status: 'ARCHIVED',
        categoryId: 'category-1',
        themeId: 'theme-1',
      },
      undefined,
    );
  });
});
