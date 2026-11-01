import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ShippingService } from './shipment.service';

const address = {
  recipientName: 'Customer',
  zipCode: '01001-000',
  street: 'Rua Teste',
  number: '10',
  neighborhood: 'Centro',
  city: 'São Paulo',
  state: 'SP',
};
const baseOrder = {
  id: 'order-1',
  orderNumber: 'ORD-1',
  paymentStatus: 'PAID',
  shippingMethod: 'PAC',
  melhorEnvioOrderId: null,
  shippingAddressSnapshot: address,
  user: {
    name: 'Customer',
    email: 'customer@example.com',
    cpf: '123.456.789-09',
    phoneNumber: '11999999999',
  },
  items: [
    {
      productId: 'product-1',
      skuSnapshot: 'SKU-1',
      productNameSnapshot: 'Product',
      unitPrice: '100.00',
      quantity: 2,
    },
  ],
};

function makeService(order = baseOrder) {
  const orderRepository = {
    findByOrderNumber: vi.fn().mockResolvedValue(order),
    claimMelhorEnvioCart: vi.fn().mockResolvedValue(order),
    updateMelhorEnvioData: vi
      .fn()
      .mockResolvedValue({ ...order, melhorEnvioOrderId: 'me-order-1' }),
    markMelhorEnvioError: vi.fn().mockResolvedValue(undefined),
  };
  const productRepository = {
    findById: vi
      .fn()
      .mockResolvedValue({
        width: '10',
        height: '20',
        length: '30',
        weight: '1',
      }),
  };
  const shippingProvider = {
    quote: vi
      .fn()
      .mockResolvedValue([
        {
          method: 'PAC',
          providerServiceId: 1,
          packages: [
            { dimensions: { width: 10, height: 20, length: 30 }, weight: 1 },
          ],
        },
      ]),
    sender: vi.fn().mockReturnValue({ name: 'Sender' }),
    createCart: vi
      .fn()
      .mockResolvedValue({ id: 'me-order-1', status: 'pending' }),
    getShipment: vi
      .fn()
      .mockResolvedValue({ status: 'posted', tracking: 'BR123' }),
  };
  return {
    service: new ShippingService(
      orderRepository as never,
      productRepository as never,
      shippingProvider as never,
    ),
    orderRepository,
    productRepository,
    shippingProvider,
  };
}

describe('ShippingService', () => {
  it('creates a Melhor Envio cart from the paid order snapshot', async () => {
    const mocks = makeService();
    await expect(mocks.service.createCart('ORD-1')).resolves.toMatchObject({
      melhorEnvio: { id: 'me-order-1' },
    });
    expect(mocks.shippingProvider.createCart).toHaveBeenCalledWith(
      expect.objectContaining({
        service: 1,
        products: [{ name: 'Product', quantity: '2', unitary_value: '100' }],
        volumes: [{ width: 10, height: 20, length: 30, weight: 1 }],
        to: expect.objectContaining({
          document: '12345678909',
          phone: '11999999999',
          postal_code: '01001000',
        }),
      }),
    );
    expect(mocks.orderRepository.updateMelhorEnvioData).toHaveBeenCalledWith(
      'order-1',
      expect.objectContaining({ orderId: 'me-order-1', status: 'pending' }),
    );
  });

  it('returns existing shipments and rejects unavailable order states', async () => {
    const existing = makeService({
      ...baseOrder,
      melhorEnvioOrderId: 'existing-order',
    });
    await expect(existing.service.createCart('ORD-1')).resolves.toMatchObject({
      melhorEnvioOrderId: 'existing-order',
    });
    expect(
      existing.orderRepository.claimMelhorEnvioCart,
    ).not.toHaveBeenCalled();

    const missing = makeService(null as never);
    await expect(missing.service.createCart('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    const unpaid = makeService({ ...baseOrder, paymentStatus: 'PENDING' });
    await expect(unpaid.service.createCart('ORD-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('marks the order as errored when cart creation fails', async () => {
    const mocks = makeService();
    mocks.shippingProvider.createCart.mockRejectedValue(
      new Error('provider unavailable'),
    );
    await expect(mocks.service.createCart('ORD-1')).rejects.toThrow(
      'provider unavailable',
    );
    expect(mocks.orderRepository.markMelhorEnvioError).toHaveBeenCalledWith(
      'order-1',
    );
  });

  it('rejects incomplete quotes and missing products', async () => {
    const noQuote = makeService();
    noQuote.shippingProvider.quote.mockResolvedValue([]);
    await expect(noQuote.service.createCart('ORD-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    const missingProduct = makeService();
    missingProduct.productRepository.findById.mockResolvedValue(undefined);
    await expect(
      missingProduct.service.createCart('ORD-1'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('synchronizes an existing shipment and validates shipment presence', async () => {
    const mocks = makeService({
      ...baseOrder,
      melhorEnvioOrderId: 'me-order-1',
    });
    await expect(mocks.service.sync('ORD-1')).resolves.toMatchObject({
      melhorEnvio: { tracking: 'BR123' },
    });
    expect(mocks.orderRepository.updateMelhorEnvioData).toHaveBeenCalledWith(
      'order-1',
      expect.objectContaining({ orderId: 'me-order-1', trackingCode: 'BR123' }),
    );
    const withoutShipment = makeService();
    await expect(withoutShipment.service.sync('ORD-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('handles cart claim races and incomplete package dimensions', async () => {
    const race = makeService();
    race.orderRepository.claimMelhorEnvioCart.mockResolvedValue(false);
    race.orderRepository.findByOrderNumber
      .mockResolvedValueOnce(baseOrder)
      .mockResolvedValueOnce({
        ...baseOrder,
        melhorEnvioOrderId: 'created-by-other-request',
      });
    await expect(race.service.createCart('ORD-1')).resolves.toMatchObject({
      melhorEnvioOrderId: 'created-by-other-request',
    });

    const alreadyCreating = makeService();
    alreadyCreating.orderRepository.claimMelhorEnvioCart.mockResolvedValue(
      false,
    );
    alreadyCreating.orderRepository.findByOrderNumber
      .mockResolvedValueOnce(baseOrder)
      .mockResolvedValueOnce(baseOrder);
    await expect(
      alreadyCreating.service.createCart('ORD-1'),
    ).rejects.toBeInstanceOf(BadRequestException);

    const incomplete = makeService();
    incomplete.shippingProvider.quote.mockResolvedValue([
      {
        method: 'PAC',
        providerServiceId: 1,
        packages: [{ dimensions: { width: 10, height: 20 }, weight: 1 }],
      },
    ]);
    await expect(incomplete.service.createCart('ORD-1')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects syncing an unknown order', async () => {
    const mocks = makeService(null as never);
    await expect(mocks.service.sync('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
