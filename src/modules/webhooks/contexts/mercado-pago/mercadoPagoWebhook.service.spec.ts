import { createHmac } from 'node:crypto';
import {
  BadRequestException,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MercadoPagoWebhookService } from './mercadoPagoWebhook.service';

const nowSeconds = 1_700_000_000;
const webhookSecret = 'webhook-secret';

function signature(
  paymentId = 'mp-1',
  requestId = 'request-1',
  timestamp = nowSeconds,
) {
  const manifest = `id:${paymentId};request-id:${requestId};ts:${timestamp};`;
  const hash = createHmac('sha256', webhookSecret)
    .update(manifest)
    .digest('hex');
  return `ts=${timestamp},v1=${hash}`;
}

function makeService(overrides: Record<string, unknown> = {}) {
  const payment = {
    id: 'payment-1',
    orderId: 'order-1',
    providerPaymentId: 'mp-1',
    amount: '100.00',
    status: 'PENDING',
  };
  const order = {
    id: 'order-1',
    orderNumber: 'ORD-1',
    userId: 'user-1',
    totalAmount: '100.00',
    status: 'PENDING_PAYMENT',
    paymentStatus: 'PENDING',
    subtotal: '100.00',
    shippingAmount: '0.00',
    discountAmount: '0.00',
    couponCode: null,
    shippingMethod: 'STANDARD',
    shippingAddressSnapshot: {},
    trackingCode: null,
    items: [],
  };
  const claimedEvent = { id: 'event-1' };
  const envProvider = {
    getMercadoPago: vi.fn().mockReturnValue({ webhookSecret }),
  };
  const paymentProvider = {
    findPayment: vi.fn().mockResolvedValue({
      id: 'mp-1',
      external_reference: 'order-1',
      transaction_amount: 100,
      status: 'approved',
    }),
  };
  const paymentRepository = {
    findByProviderPaymentId: vi.fn().mockResolvedValue(payment),
    findByProviderOrderId: vi.fn(),
    updateProviderPayment: vi
      .fn()
      .mockResolvedValue({ ...payment, status: 'PAID' }),
    updateFromWebhook: vi
      .fn()
      .mockResolvedValue({ ...payment, status: 'PAID' }),
  };
  const webhookEventRepository = {
    claim: vi.fn().mockResolvedValue({ claimed: true, event: claimedEvent }),
    markProcessed: vi.fn().mockResolvedValue(undefined),
    markFailed: vi.fn().mockResolvedValue(undefined),
  };
  const orderRepository = {
    findById: vi.fn().mockResolvedValue(order),
  };
  const usersRepository = {
    findById: vi.fn().mockResolvedValue({ email: 'customer@example.com' }),
  };
  const notificationMailer = {
    send: vi.fn().mockResolvedValue(undefined),
  };
  const eventEmitter = {
    emitAsync: vi.fn().mockResolvedValue([]),
  };
  const service = new MercadoPagoWebhookService(
    envProvider as never,
    paymentProvider as never,
    paymentRepository as never,
    webhookEventRepository as never,
    orderRepository as never,
    usersRepository as never,
    notificationMailer as never,
    eventEmitter as never,
  );
  return {
    service,
    paymentProvider,
    paymentRepository,
    webhookEventRepository,
    orderRepository,
    usersRepository,
    notificationMailer,
    eventEmitter,
    ...overrides,
  };
}

describe('MercadoPagoWebhookService', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('rejects invalid signatures before claiming the webhook event', async () => {
    vi.setSystemTime(new Date(nowSeconds * 1000));
    const mocks = makeService();

    await expect(
      mocks.service.execute({
        signature: 'ts=1700000000,v1=invalid',
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'payment',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(mocks.webhookEventRepository.claim).not.toHaveBeenCalled();
  });

  it('returns a duplicate response without processing an already claimed event', async () => {
    vi.setSystemTime(new Date(nowSeconds * 1000));
    const mocks = makeService();
    mocks.webhookEventRepository.claim.mockResolvedValue({
      claimed: false,
      event: { id: 'event-1', status: 'PROCESSED' },
    });

    await expect(
      mocks.service.execute({
        signature: signature(),
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'payment',
      }),
    ).resolves.toEqual({ received: true, duplicate: true });

    expect(mocks.paymentProvider.findPayment).not.toHaveBeenCalled();
  });

  it('updates a payment, emits the status event and notifies the customer when approved', async () => {
    vi.setSystemTime(new Date(nowSeconds * 1000));
    const mocks = makeService();

    await expect(
      mocks.service.execute({
        signature: signature(),
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'payment',
      }),
    ).resolves.toEqual({ received: true });

    expect(mocks.paymentRepository.updateFromWebhook).toHaveBeenCalledWith(
      'payment-1',
      'order-1',
      'PAID',
      undefined,
    );
    expect(mocks.eventEmitter.emitAsync).toHaveBeenCalledTimes(1);
    expect(mocks.notificationMailer.send).toHaveBeenCalledWith(
      'customer@example.com',
      'paid',
      expect.any(Object),
    );
    expect(mocks.webhookEventRepository.markProcessed).toHaveBeenCalledWith(
      'event-1',
    );
  });

  it('marks the event as failed when the provider amount does not match the payment', async () => {
    vi.setSystemTime(new Date(nowSeconds * 1000));
    const mocks = makeService();
    mocks.paymentProvider.findPayment.mockResolvedValue({
      id: 'mp-1',
      transaction_amount: 99,
      status: 'approved',
    });

    await expect(
      mocks.service.execute({
        signature: signature(),
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'payment',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(mocks.webhookEventRepository.markFailed).toHaveBeenCalledWith(
      'event-1',
      'Payment amount does not match the order',
    );
    expect(mocks.webhookEventRepository.markProcessed).not.toHaveBeenCalled();
  });

  it('marks non-payment notifications as processed without querying the provider', async () => {
    vi.setSystemTime(new Date(nowSeconds * 1000));
    const mocks = makeService();

    await expect(
      mocks.service.execute({
        signature: signature(),
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'merchant_order',
      }),
    ).resolves.toEqual({ received: true });

    expect(mocks.paymentProvider.findPayment).not.toHaveBeenCalled();
    expect(mocks.webhookEventRepository.markProcessed).toHaveBeenCalledWith(
      'event-1',
    );
  });

  it('uses the local order reference when the provider payment id is not registered', async () => {
    vi.setSystemTime(new Date(nowSeconds * 1000));
    const mocks = makeService();
    mocks.paymentRepository.findByProviderPaymentId.mockResolvedValue(
      undefined,
    );
    mocks.paymentRepository.findByProviderOrderId.mockResolvedValue({
      id: 'payment-1',
      orderId: 'order-1',
      providerPaymentId: null,
      amount: '100.00',
      status: 'PENDING',
    });

    await expect(
      mocks.service.execute({
        signature: signature(),
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'payment',
      }),
    ).resolves.toEqual({ received: true });
    expect(mocks.paymentRepository.findByProviderOrderId).toHaveBeenCalledWith(
      'order-1',
    );
    expect(mocks.paymentRepository.updateProviderPayment).toHaveBeenCalledWith(
      'payment-1',
      'mp-1',
      'PAID',
    );
  });

  it('marks failed when the payment is not registered locally', async () => {
    vi.setSystemTime(new Date(nowSeconds * 1000));
    const mocks = makeService();
    mocks.paymentRepository.findByProviderPaymentId.mockResolvedValue(
      undefined,
    );
    await expect(
      mocks.service.execute({
        signature: signature(),
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'payment',
      }),
    ).rejects.toBeInstanceOf(ServiceUnavailableException);
    expect(mocks.webhookEventRepository.markFailed).toHaveBeenCalledWith(
      'event-1',
      'Payment is not registered locally yet',
    );
  });

  it('notifies cancellation and rejects provider identity mismatches', async () => {
    vi.setSystemTime(new Date(nowSeconds * 1000));
    const cancelled = makeService();
    cancelled.paymentProvider.findPayment.mockResolvedValue({
      id: 'mp-1',
      external_reference: 'order-1',
      transaction_amount: 100,
      status: 'cancelled',
    });
    cancelled.paymentRepository.updateFromWebhook.mockResolvedValue({
      id: 'payment-1',
      orderId: 'order-1',
      status: 'CANCELLED',
    });
    await expect(
      cancelled.service.execute({
        signature: signature(),
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'payment',
      }),
    ).resolves.toEqual({ received: true });
    await Promise.resolve();
    expect(cancelled.notificationMailer.send).toHaveBeenCalledWith(
      'customer@example.com',
      'cancelled',
      expect.any(Object),
    );

    const mismatch = makeService();
    mismatch.paymentProvider.findPayment.mockResolvedValue({
      id: 'other-payment',
      transaction_amount: 100,
      status: 'approved',
    });
    await expect(
      mismatch.service.execute({
        signature: signature(),
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'payment',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects malformed and expired signatures', async () => {
    const malformed = makeService();
    await expect(
      malformed.service.execute({
        signature: 'ts=1700000000',
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'payment',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);

    vi.setSystemTime(new Date((nowSeconds + 301) * 1000));
    const expired = makeService();
    await expect(
      expired.service.execute({
        signature: signature(),
        requestId: 'request-1',
        paymentId: 'mp-1',
        type: 'payment',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
