import { describe, expect, it, vi } from 'vitest';
import { ListThemeService } from './list.service';

describe('ListThemeService', () => {
  it('only exposes active themes to visitors', async () => {
    const repository = { list: vi.fn().mockResolvedValue({ content: [] }) };
    await new ListThemeService(
      repository as never,
      { user: { role: 'USER' } } as never,
    ).execute({ page: 1, pageSize: 10, isActive: false });
    expect(repository.list).toHaveBeenCalledWith(
      { page: 1, pageSize: 10 },
      { name: undefined, isActive: true },
    );
  });

  it('preserves admin filters', async () => {
    const repository = { list: vi.fn().mockResolvedValue({ content: [] }) };
    await new ListThemeService(
      repository as never,
      { user: { role: 'ADMIN' } } as never,
    ).execute({ page: 2, pageSize: 5, name: 'Home', isActive: false });
    expect(repository.list).toHaveBeenCalledWith(
      { page: 2, pageSize: 5 },
      { name: 'Home', isActive: false },
    );
  });
});
