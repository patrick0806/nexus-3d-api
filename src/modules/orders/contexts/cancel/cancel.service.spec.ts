import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { UserRole } from '@config/database/schema';
import { CancelOrderService } from './cancel.service';

const order = {
  id: 'order-1',
  userId: 'user-1',
  orderNumber: 'ORD-1',
  status: 'PENDING_PAYMENT',
  paymentStatus: 'PENDING',
  subtotal: '100.00',
  shippingAmount: '10.00',
  discountAmount: '0.00',
  couponCode: null,
  shippingMethod: 'STANDARD',
  totalAmount: '110.00',
  shippingAddressSnapshot: {
    recipientName: 'Customer',
    zipCode: '01001000',
    street: 'Rua Teste',
    number: '1',
    neighborhood: 'Centro',
    city: 'São Paulo',
    state: 'SP',
  },
  trackingCode: null,
  items: [],
  payment: { method: 'PIX', installments: 1, status: 'PENDING' },
};

function makeService(current: typeof order | null = order) {
  const orderRepository = {
    findById: vi.fn().mockResolvedValue(current),
    cancel: vi
      .fn()
      .mockResolvedValue({
        ...current,
        status: 'CANCELLED',
        paymentStatus: 'CANCELLED',
      }),
  };
  const usersRepository = {
    findById: vi.fn().mockResolvedValue({ email: 'customer@example.com' }),
  };
  const notificationMailer = { send: vi.fn().mockResolvedValue(undefined) };
  return {
    service: new CancelOrderService(
      orderRepository as never,
      usersRepository as never,
      notificationMailer as never,
    ),
    orderRepository,
    usersRepository,
    notificationMailer,
  };
}

describe('CancelOrderService', () => {
  it('cancels an owned pending order and notifies the customer', async () => {
    const mocks = makeService();
    await mocks.service.execute(
      { id: 'user-1', role: UserRole.USER } as never,
      'order-1',
    );
    expect(mocks.orderRepository.cancel).toHaveBeenCalledWith('order-1');
    expect(mocks.notificationMailer.send).toHaveBeenCalledWith(
      'customer@example.com',
      'cancelled',
      expect.any(Object),
    );
  });

  it('allows admins to cancel another user order', async () => {
    const mocks = makeService();
    await mocks.service.execute(
      { id: 'admin-1', role: UserRole.ADMIN } as never,
      'order-1',
    );
    expect(mocks.orderRepository.cancel).toHaveBeenCalledWith('order-1');
  });

  it('hides missing or unauthorized orders and rejects non-pending orders', async () => {
    const missing = makeService(null);
    await expect(
      missing.service.execute(
        { id: 'user-1', role: UserRole.USER } as never,
        'missing',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    const unauthorized = makeService();
    await expect(
      unauthorized.service.execute(
        { id: 'other-user', role: UserRole.USER } as never,
        'order-1',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    const paid = makeService({
      ...order,
      status: 'PAID',
      paymentStatus: 'PAID',
    });
    await expect(
      paid.service.execute(
        { id: 'user-1', role: UserRole.USER } as never,
        'order-1',
      ),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
