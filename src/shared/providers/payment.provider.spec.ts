import { BadGatewayException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import {
  FakePaymentProvider,
  MercadoPagoPaymentProvider,
  mapMercadoPagoStatus,
} from './payment.provider';

const input = {
  orderId: 'order-1',
  amount: '125.50',
  idempotencyKey: 'checkout-key',
  payerAddress: {
    zipCode: '01001-000',
    street: 'Rua Teste',
    number: '10',
    neighborhood: 'Centro',
    city: 'São Paulo',
    state: 'SP',
  },
  payment: {
    method: 'CARD' as const,
    token: 'card-token',
    paymentMethodId: 'visa',
    issuerId: 123,
    installments: 3,
    payerEmail: 'customer@example.com',
    payerDocument: '123.456.789-09',
  },
};

function makeProvider(
  response = {
    ok: true,
    status: 201,
    data: {
      id: 12345,
      status: 'approved',
      point_of_interaction: {
        transaction_data: {
          qr_code: 'qr-code',
          qr_code_base64: 'qr-base64',
          ticket_url: 'https://ticket.example.com',
        },
      },
    },
  },
) {
  const http = {
    post: vi.fn().mockResolvedValue(response),
    get: vi.fn().mockResolvedValue(response),
  };
  return { provider: new MercadoPagoPaymentProvider(http as never), http };
}

describe('MercadoPagoPaymentProvider', () => {
  it('creates a card payment with the normalized payer payload', async () => {
    const mocks = makeProvider();

    await expect(mocks.provider.createPayment(input)).resolves.toEqual({
      providerPaymentId: '12345',
      status: 'PAID',
      action: {
        qrCode: 'qr-code',
        qrCodeBase64: 'qr-base64',
        ticketUrl: 'https://ticket.example.com',
      },
    });

    expect(mocks.http.post).toHaveBeenCalledWith('/v1/payments', {
      json: expect.objectContaining({
        transaction_amount: 125.5,
        external_reference: 'order-1',
        payment_method_id: 'visa',
        installments: 3,
        issuer_id: 123,
        token: 'card-token',
        payer: expect.objectContaining({
          email: 'customer@example.com',
          identification: { type: 'CPF', number: '12345678909' },
          address: expect.objectContaining({
            zip_code: '01001000',
            federal_unit: 'SP',
          }),
        }),
      }),
      headers: { 'X-Idempotency-Key': 'checkout-key' },
    });
  });

  it('uses the default payment method for PIX and maps processing statuses', async () => {
    const mocks = makeProvider({
      ok: true,
      status: 201,
      data: { id: 456, status: 'pending' },
    });

    const result = await mocks.provider.createPayment({
      ...input,
      payment: {
        method: 'PIX',
        installments: 1,
        payerEmail: input.payment.payerEmail,
        payerDocument: input.payment.payerDocument,
      },
    });

    expect(result).toMatchObject({
      providerPaymentId: '456',
      status: 'PROCESSING',
    });
    expect(mocks.http.post.mock.calls[0][1].json).toMatchObject({
      payment_method_id: 'pix',
    });
    expect(mapMercadoPagoStatus('approved')).toBe('PAID');
    expect(mapMercadoPagoStatus('rejected')).toBe('FAILED');
    expect(mapMercadoPagoStatus('cancelled')).toBe('CANCELLED');
    expect(mapMercadoPagoStatus('in_process')).toBe('PROCESSING');
  });

  it('builds a boleto CNPJ payment without optional card fields or address', async () => {
    const mocks = makeProvider({
      ok: true,
      status: 201,
      data: { id: 789, status: 'pending' },
    });
    await mocks.provider.createPayment({
      ...input,
      payerAddress: undefined,
      payment: {
        method: 'BOLETO',
        installments: 1,
        payerEmail: 'company@example.com',
        payerDocument: '12.345.678/0001-90',
      },
    });
    expect(mocks.http.post.mock.calls[0][1].json).toMatchObject({
      payment_method_id: 'bolbradesco',
      payer: { identification: { type: 'CNPJ', number: '12345678000190' } },
    });
    expect(mocks.http.post.mock.calls[0][1].json.payer.address).toBeUndefined();
  });

  it('converts network and provider failures to BadGatewayException', async () => {
    const network = makeProvider();
    network.http.post.mockRejectedValue(new Error('timeout'));
    await expect(network.provider.createPayment(input)).rejects.toBeInstanceOf(
      BadGatewayException,
    );

    const rejected = makeProvider({
      ok: false,
      status: 400,
      data: { error: 'invalid_payment' },
    });
    await expect(rejected.provider.createPayment(input)).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('retrieves a payment and rejects incomplete provider responses', async () => {
    const mocks = makeProvider({
      ok: true,
      status: 200,
      data: { id: 12345, status: 'approved' },
    });
    await expect(mocks.provider.findPayment('12345')).resolves.toEqual({
      id: 12345,
      status: 'approved',
    });
    expect(mocks.http.get).toHaveBeenCalledWith('/v1/payments/:paymentId', {
      params: { paymentId: '12345' },
    });

    const missing = makeProvider({ ok: true, status: 200, data: {} });
    await expect(missing.provider.findPayment('12345')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('converts payment lookup network failures to BadGatewayException', async () => {
    const mocks = makeProvider();
    mocks.http.get.mockRejectedValue(new Error('timeout'));
    await expect(mocks.provider.findPayment('12345')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });
});

describe('FakePaymentProvider', () => {
  it('creates a pending payment using the order identifier', async () => {
    await expect(
      new FakePaymentProvider().createPayment({ orderId: 'order-1' } as never),
    ).resolves.toEqual({
      providerPaymentId: 'fake_order-1',
      status: 'PENDING',
    });
  });
});
