import { afterEach, describe, expect, it, vi } from 'vitest';
import { OrderCreatedNotificationService } from '@modules/notifications/contexts/orderCreated/orderCreated.service';

describe('OrderCreatedNotificationService', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('posts a new order notification to Slack', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    const service = new OrderCreatedNotificationService({
      get: vi.fn().mockReturnValue('https://hooks.slack.test/orders'),
    } as never);

    await service.handle({
      orderId: 'order-id',
      orderNumber: 'ORD-123',
      totalAmount: '89.90',
      paymentMethod: 'PIX',
      customerEmail: 'customer@example.com',
    });

    expect(fetchMock).toHaveBeenCalledWith(
      'https://hooks.slack.test/orders',
      expect.objectContaining({
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: expect.stringContaining('ORD-123'),
      }),
    );
  });

  it('does nothing when the Slack webhook is not configured', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const service = new OrderCreatedNotificationService({
      get: vi.fn().mockReturnValue(undefined),
    } as never);

    await service.handle({
      orderId: 'order-id',
      orderNumber: 'ORD-123',
      totalAmount: '89.90',
      paymentMethod: 'PIX',
      customerEmail: 'customer@example.com',
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
