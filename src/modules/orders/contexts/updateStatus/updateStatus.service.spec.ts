import { describe, expect, it, vi } from 'vitest';
import { UpdateOrderStatusService } from './updateStatus.service';

describe('UpdateOrderStatusService', () => {
  it('enforces the order status transition machine', async () => {
    const repository = {
      findById: vi
        .fn()
        .mockResolvedValue({ id: 'order-id', status: 'CANCELLED' }),
      updateStatus: vi.fn(),
    };
    const service = new UpdateOrderStatusService(repository as never);
    await expect(
      service.execute('order-id', { status: 'PAID' }),
    ).rejects.toMatchObject({ status: 409 });
    expect(repository.updateStatus).not.toHaveBeenCalled();
  });

  it('updates to PAID and sends the customer notification', async () => {
    const order = {
      id: 'order-id',
      userId: 'user-1',
      status: 'PENDING_PAYMENT',
      items: [],
      payment: { status: 'PENDING' },
    };
    const repository = {
      findById: vi.fn().mockResolvedValue(order),
      updateStatus: vi.fn().mockResolvedValue({ ...order, status: 'PAID' }),
    };
    const usersRepository = {
      findById: vi.fn().mockResolvedValue({ email: 'customer@example.com' }),
    };
    const notificationMailer = { send: vi.fn().mockResolvedValue(undefined) };

    await expect(
      new UpdateOrderStatusService(
        repository as never,
        usersRepository as never,
        notificationMailer as never,
      ).execute('order-id', { status: 'PAID' }),
    ).resolves.toMatchObject({ status: 'PAID' });
    await Promise.resolve();
    expect(notificationMailer.send).toHaveBeenCalledWith(
      'customer@example.com',
      'paid',
      expect.any(Object),
    );
  });

  it('rejects an unknown order', async () => {
    const repository = { findById: vi.fn().mockResolvedValue(undefined) };
    await expect(
      new UpdateOrderStatusService(
        repository as never,
        {} as never,
        {} as never,
      ).execute('missing', { status: 'PAID' }),
    ).rejects.toMatchObject({ status: 404 });
  });
});
