import { describe, expect, it, vi } from 'vitest';
import { UserRole } from '@config/database/schema';
import { FindOrderByIdService } from './findById.service';

describe('FindOrderByIdService', () => {
  it('rejects access to another user order', async () => {
    const service = new FindOrderByIdService(
      {
        findByOrderNumber: vi
          .fn()
          .mockResolvedValue({ id: 'order-id', userId: 'owner-id' }),
      } as never,
      {
        findById: vi
          .fn()
          .mockResolvedValue({
            status: 'ACTIVE',
            width: '10',
            height: '10',
            length: '10',
            weight: '1',
          }),
      } as never,
    );
    await expect(
      service.execute(
        { id: 'other-id', role: UserRole.USER } as never,
        'ORD-123',
      ),
    ).rejects.toMatchObject({ status: 403 });
  });

  it('rejects a missing order and allows its owner or an admin', async () => {
    const repository = {
      findByOrderNumber: vi.fn().mockResolvedValue(undefined),
    };
    const service = new FindOrderByIdService(repository as never);
    await expect(
      service.execute(
        { id: 'user-1', role: UserRole.USER } as never,
        'missing',
      ),
    ).rejects.toMatchObject({ status: 404 });

    repository.findByOrderNumber.mockResolvedValue({
      id: 'order-1',
      userId: 'user-1',
    });
    await expect(
      service.execute({ id: 'user-1', role: UserRole.USER } as never, 'ORD-1'),
    ).resolves.toMatchObject({ id: 'order-1' });
    await expect(
      service.execute({ id: 'admin', role: UserRole.ADMIN } as never, 'ORD-1'),
    ).resolves.toMatchObject({ id: 'order-1' });
  });
});
