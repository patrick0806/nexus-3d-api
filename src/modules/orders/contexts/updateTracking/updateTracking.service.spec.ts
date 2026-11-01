import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UpdateTrackingService } from './updateTracking.service';

const order = {
  id: 'order-1',
  userId: 'user-1',
  orderNumber: 'ORD-1',
  status: 'PAID',
  paymentStatus: 'PAID',
  subtotal: '100.00',
  shippingAmount: '10.00',
  discountAmount: '0.00',
  couponCode: null,
  shippingMethod: 'STANDARD',
  totalAmount: '110.00',
  shippingAddressSnapshot: {
    recipientName: 'Customer',
    zipCode: '01001000',
    street: 'Rua',
    number: '1',
    neighborhood: 'Centro',
    city: 'São Paulo',
    state: 'SP',
  },
  trackingCode: null,
  items: [],
  payment: { method: 'PIX', installments: 1, status: 'PAID' },
};

describe('UpdateTrackingService', () => {
  it('updates tracking and notifies the customer', async () => {
    const updated = { ...order, trackingCode: 'BR123' };
    const repository = {
      findById: vi.fn().mockResolvedValue(order),
      updateTrackingCode: vi.fn().mockResolvedValue(updated),
    };
    const users = {
      findById: vi.fn().mockResolvedValue({ email: 'customer@example.com' }),
    };
    const mailer = { send: vi.fn().mockResolvedValue(undefined) };
    await expect(
      new UpdateTrackingService(
        repository as never,
        users as never,
        mailer as never,
      ).execute('order-1', { trackingCode: 'BR123' }),
    ).resolves.toBe(updated);
    expect(mailer.send).toHaveBeenCalledWith(
      'customer@example.com',
      'tracking',
      expect.any(Object),
    );
  });

  it('rejects missing orders and skips notification when no update is returned', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue(undefined),
      updateTrackingCode: vi.fn(),
    };
    const users = { findById: vi.fn() };
    const mailer = { send: vi.fn() };
    await expect(
      new UpdateTrackingService(
        repository as never,
        users as never,
        mailer as never,
      ).execute('missing', { trackingCode: 'BR123' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    repository.findById.mockResolvedValue(order);
    repository.updateTrackingCode.mockResolvedValue(undefined);
    await new UpdateTrackingService(
      repository as never,
      users as never,
      mailer as never,
    ).execute('order-1', { trackingCode: 'BR123' });
    expect(mailer.send).not.toHaveBeenCalled();
  });
});
