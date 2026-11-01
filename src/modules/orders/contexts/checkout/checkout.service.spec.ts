import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CheckoutService } from './checkout.service';
import type { CheckoutDTO } from './checkout.schema';

const address = {
  recipientName: 'Customer',
  zipCode: '01001-000',
  street: 'Rua Teste',
  number: '10',
  neighborhood: 'Centro',
  city: 'São Paulo',
  state: 'SP',
};

const baseData: CheckoutDTO = {
  items: [{ variantId: 'variant-1', quantity: 2 }],
  shippingAddress: address,
  shippingMethod: 'STANDARD',
  payment: {
    method: 'PIX',
    installments: 1,
    payerEmail: 'customer@example.com',
    payerDocument: '12345678909',
  },
};

function makeService(
  options: {
    variant?: Record<string, unknown> | null;
    product?: Record<string, unknown> | null;
    quotes?: Array<Record<string, unknown>>;
    coupon?: Record<string, unknown> | null;
    paymentProvider?: Record<string, unknown>;
  } = {},
) {
  const tx = {};
  const variant =
    options.variant === undefined
      ? {
          id: 'variant-1',
          productId: 'product-1',
          name: 'Standard',
          sku: 'SKU-1',
          status: 'ACTIVE',
          price: '100.00',
          discount: 10,
          discountType: 'PERCENTAGE',
        }
      : options.variant;
  const variantRepository = {
    findById: vi.fn().mockResolvedValue(variant),
  };
  const product =
    options.product === undefined
      ? {
          id: 'product-1',
          name: 'Product',
          status: 'ACTIVE',
          width: '10',
          height: '20',
          length: '30',
          weight: '1',
        }
      : options.product;
  const productRepository = {
    findById: vi.fn().mockResolvedValue(product),
  };
  const orderRepository = {
    create: vi.fn().mockResolvedValue({
      id: 'order-1',
      orderNumber: 'ORD-1',
      status: 'PENDING_PAYMENT',
      paymentStatus: 'PENDING',
      subtotal: '180.00',
      discountAmount: '20.00',
      couponCode: null,
      shippingAmount: '15.00',
      shippingMethod: 'STANDARD',
      totalAmount: '195.00',
      shippingAddressSnapshot: address,
      trackingCode: null,
    }),
    createItem: vi.fn().mockResolvedValue({}),
  };
  const paymentRepository = {
    create: vi.fn().mockResolvedValue({
      id: 'payment-1',
      method: 'PIX',
      installments: 1,
      status: 'PENDING',
    }),
    updateProviderPayment: vi.fn().mockResolvedValue({
      id: 'payment-1',
      method: 'PIX',
      installments: 1,
      status: 'PENDING',
    }),
    markCreationFailed: vi.fn(),
  };
  const couponRepository = {
    findValid: vi.fn().mockResolvedValue(options.coupon ?? null),
    incrementUsage: vi.fn().mockResolvedValue(true),
  };
  const shippingProvider = {
    quote: vi.fn().mockResolvedValue(
      options.quotes ?? [
        {
          method: 'STANDARD',
          amount: '15.00',
          estimatedDays: 5,
          destinationZipCode: '01001000',
        },
      ],
    ),
  };
  const paymentProvider = {
    createPayment: vi.fn().mockResolvedValue({
      providerPaymentId: 'mp-1',
      status: 'PENDING',
      action: { qrCode: 'qr-code' },
    }),
    ...options.paymentProvider,
  };
  const notificationMailer = { send: vi.fn().mockResolvedValue(undefined) };
  const eventEmitter = { emitAsync: vi.fn().mockResolvedValue([]) };
  const db = {
    transaction: vi.fn(
      async (callback: (executor: unknown) => Promise<unknown>) => callback(tx),
    ),
  };

  const service = new CheckoutService(
    db as never,
    productRepository as never,
    variantRepository as never,
    orderRepository as never,
    paymentRepository as never,
    couponRepository as never,
    shippingProvider as never,
    paymentProvider as never,
    notificationMailer as never,
    eventEmitter as never,
  );

  return {
    service,
    tx,
    variantRepository,
    productRepository,
    orderRepository,
    paymentRepository,
    couponRepository,
    shippingProvider,
    paymentProvider,
    notificationMailer,
    eventEmitter,
    db,
  };
}

describe('CheckoutService', () => {
  it.each([
    { discountType: 'PERCENTAGE', discount: 10, expectedUnitPrice: '90.00' },
    { discountType: 'FIXED', discount: 25, expectedUnitPrice: '75.00' },
  ])(
    'uses the variant $discountType discount in checkout totals',
    async ({ discountType, discount, expectedUnitPrice }) => {
      const mocks = makeService({
        variant: {
          id: 'variant-1',
          productId: 'product-1',
          name: 'Standard',
          sku: 'SKU-1',
          status: 'ACTIVE',
          price: '100.00',
          discount,
          discountType,
        },
      });

      const result = await mocks.service.execute(
        'user-1',
        'customer@example.com',
        baseData,
        'checkout-key',
      );

      expect(mocks.orderRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          subtotal: discountType === 'FIXED' ? '150.00' : '180.00',
          discountAmount: discountType === 'FIXED' ? '50.00' : '20.00',
          totalAmount: discountType === 'FIXED' ? '165.00' : '195.00',
        }),
        mocks.tx,
      );
      expect(mocks.orderRepository.createItem).toHaveBeenCalledWith(
        expect.objectContaining({
          unitPrice: expectedUnitPrice,
          total: `${Number(expectedUnitPrice) * 2}.00`,
        }),
        mocks.tx,
      );
      expect(mocks.shippingProvider.quote).toHaveBeenCalledWith(
        expect.objectContaining({
          products: [
            expect.objectContaining({
              insurance_value: Number(expectedUnitPrice),
            }),
          ],
        }),
      );
      expect(mocks.paymentProvider.createPayment).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: discountType === 'FIXED' ? '165.00' : '195.00',
        }),
      );
      expect(result.paymentAction).toEqual({ qrCode: 'qr-code' });
    },
  );

  it('applies a coupon after the variant discount and increments usage in the transaction', async () => {
    const mocks = makeService({
      coupon: {
        id: 'coupon-1',
        code: 'SAVE10',
        discountType: 'PERCENTAGE',
        discountValue: '10',
      },
    });

    await mocks.service.execute(
      'user-1',
      'customer@example.com',
      {
        ...baseData,
        couponCode: 'SAVE10',
      },
      'checkout-key',
    );

    expect(mocks.couponRepository.findValid).toHaveBeenNthCalledWith(
      1,
      'SAVE10',
      '180.00',
    );
    expect(mocks.couponRepository.findValid).toHaveBeenNthCalledWith(
      2,
      'SAVE10',
      '180.00',
      mocks.tx,
    );
    expect(mocks.couponRepository.incrementUsage).toHaveBeenCalledWith(
      'coupon-1',
      mocks.tx,
    );
    expect(mocks.orderRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        subtotal: '180.00',
        couponCode: 'SAVE10',
        couponDiscountAmount: '18.00',
        discountAmount: '38.00',
        totalAmount: '177.00',
      }),
      mocks.tx,
    );
  });

  it('rejects unavailable products, variants and shipping methods before creating an order', async () => {
    const missingVariant = makeService({ variant: null });
    await expect(
      missingVariant.service.execute(
        'user-1',
        'user@example.com',
        baseData,
        'key',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);

    const inactiveProduct = makeService({
      product: { id: 'product-1', status: 'ARCHIVED' },
    });
    await expect(
      inactiveProduct.service.execute(
        'user-1',
        'user@example.com',
        baseData,
        'key',
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    const unavailableShipping = makeService({ quotes: [] });
    await expect(
      unavailableShipping.service.execute(
        'user-1',
        'user@example.com',
        baseData,
        'key',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(unavailableShipping.orderRepository.create).not.toHaveBeenCalled();
  });

  it('marks the local payment as failed when the provider rejects creation', async () => {
    const providerError = new Error('provider unavailable');
    const mocks = makeService({
      paymentProvider: {
        createPayment: vi.fn().mockRejectedValue(providerError),
      },
    });

    await expect(
      mocks.service.execute(
        'user-1',
        'customer@example.com',
        baseData,
        'checkout-key',
      ),
    ).rejects.toBe(providerError);

    expect(mocks.paymentRepository.markCreationFailed).toHaveBeenCalledWith(
      'payment-1',
      'order-1',
      'provider unavailable',
    );
  });

  it('retries the local payment association once when the provider payment was accepted', async () => {
    const mocks = makeService();
    const associationError = new Error('temporary database failure');
    mocks.paymentRepository.updateProviderPayment
      .mockRejectedValueOnce(associationError)
      .mockResolvedValueOnce({
        id: 'payment-1',
        method: 'PIX',
        installments: 1,
        status: 'PENDING',
        providerPaymentId: 'mp-1',
      });

    const result = await mocks.service.execute(
      'user-1',
      'customer@example.com',
      baseData,
      'checkout-key',
    );

    expect(mocks.paymentRepository.updateProviderPayment).toHaveBeenCalledTimes(
      2,
    );
    expect(result.payment.providerPaymentId).toBe('mp-1');
  });

  it('rejects unavailable coupons before and during the transaction', async () => {
    const invalid = makeService();
    await expect(
      invalid.service.execute(
        'user-1',
        'customer@example.com',
        { ...baseData, couponCode: 'INVALID' },
        'checkout-key',
      ),
    ).rejects.toMatchObject({ status: 400 });

    const consumed = makeService({
      coupon: {
        id: 'coupon-1',
        code: 'SAVE10',
        discountType: 'PERCENTAGE',
        discountValue: '10',
      },
    });
    consumed.couponRepository.incrementUsage.mockResolvedValue(false);
    await expect(
      consumed.service.execute(
        'user-1',
        'customer@example.com',
        { ...baseData, couponCode: 'SAVE10' },
        'checkout-key',
      ),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('propagates a second failure when associating the provider payment', async () => {
    const mocks = makeService();
    const firstError = new Error('first failure');
    mocks.paymentRepository.updateProviderPayment.mockRejectedValue(firstError);
    await expect(
      mocks.service.execute(
        'user-1',
        'customer@example.com',
        baseData,
        'checkout-key',
      ),
    ).rejects.toBe(firstError);
  });

  it('absorbs notification and event listener failures after checkout', async () => {
    const mocks = makeService();
    mocks.notificationMailer.send.mockRejectedValue(
      new Error('mail unavailable'),
    );
    mocks.eventEmitter.emitAsync.mockRejectedValue(
      new Error('event unavailable'),
    );
    await expect(
      mocks.service.execute(
        'user-1',
        'customer@example.com',
        baseData,
        'checkout-key',
      ),
    ).resolves.toMatchObject({ id: 'order-1' });
    await Promise.resolve();
  });

  it('handles variants without discounts and addresses without state', async () => {
    const mocks = makeService({
      variant: {
        id: 'variant-1',
        productId: 'product-1',
        name: 'Standard',
        sku: 'SKU-1',
        status: 'ACTIVE',
        price: '100.00',
        discount: undefined,
        discountType: 'PERCENTAGE',
      },
    });
    await mocks.service.execute(
      'user-1',
      'customer@example.com',
      {
        ...baseData,
        shippingAddress: { ...address, state: undefined },
      } as never,
      'checkout-key',
    );
    expect(mocks.shippingProvider.quote).toHaveBeenCalledWith(
      expect.objectContaining({ state: '' }),
    );
  });
});
