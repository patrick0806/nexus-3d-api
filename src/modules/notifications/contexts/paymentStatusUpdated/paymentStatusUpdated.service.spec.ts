import { afterEach, describe, expect, it, vi } from 'vitest';
import { PaymentStatusUpdatedNotificationService } from './paymentStatusUpdated.service';

describe('PaymentStatusUpdatedNotificationService', () => {
  afterEach(() => vi.restoreAllMocks());

  it('notifies Slack when a payment is paid or cancelled', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal('fetch', fetchMock);
    const service = new PaymentStatusUpdatedNotificationService({
      get: vi.fn().mockReturnValue('https://hooks.slack.test/orders'),
    } as never);
    await service.handle({
      orderId: 'order-id',
      orderNumber: 'ORD-123',
      totalAmount: '89.90',
      previousStatus: 'PENDING',
      status: 'PAID',
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://hooks.slack.test/orders',
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('Pagamento pago'),
      }),
    );
  });

  it('handles invalid events and failed Slack responses', async () => {
    const error = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 500 });
    vi.stubGlobal('fetch', fetchMock);
    const service = new PaymentStatusUpdatedNotificationService({
      get: vi.fn().mockReturnValue('https://hooks.slack.test/orders'),
    } as never);

    await service.handle({ invalid: true } as never);
    expect(fetchMock).not.toHaveBeenCalled();
    await service.handle({
      orderId: 'order-id',
      orderNumber: 'ORD-123',
      totalAmount: '89.90',
      previousStatus: 'PENDING',
      status: 'CANCELLED',
    });
    expect(fetchMock).toHaveBeenCalledOnce();
    error.mockRestore();
  });

  it('does nothing when Slack is not configured', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const service = new PaymentStatusUpdatedNotificationService({
      get: vi.fn().mockReturnValue(undefined),
    } as never);
    await service.handle({
      orderId: 'order-id',
      orderNumber: 'ORD-123',
      totalAmount: '89.90',
      previousStatus: 'PENDING',
      status: 'PAID',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
