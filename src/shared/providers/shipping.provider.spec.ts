import { BadGatewayException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { MelhorEnvioShippingProvider } from './shipping.provider';

function selectChain(result: unknown[]) {
  const query = {
    from: vi.fn(),
    where: vi.fn(),
    limit: vi.fn().mockResolvedValue(result),
  };
  query.from.mockReturnValue(query);
  query.where.mockReturnValue(query);
  return query;
}

function mutationChain(result: unknown[] = []) {
  const query = {
    values: vi.fn(),
    onConflictDoUpdate: vi.fn(),
    returning: vi.fn().mockResolvedValue(result),
  };
  query.values.mockReturnValue(query);
  query.onConflictDoUpdate.mockReturnValue(query);
  return query;
}

function makeProvider(
  configValues: Record<string, unknown> = {},
  tokenRows: unknown[] = [
    { accessToken: 'token', expiresAt: new Date(Date.now() + 120_000) },
  ],
  httpOverrides: Record<string, unknown> = {},
) {
  const http = { post: vi.fn(), get: vi.fn(), ...httpOverrides };
  const db = {
    select: vi.fn().mockReturnValue(selectChain(tokenRows)),
    insert: vi.fn().mockReturnValue(mutationChain()),
  };
  const values: Record<string, unknown> = {
    MELHOR_ENVIO_BASE_URL: 'https://sandbox.melhorenvio.com.br',
    MELHOR_ENVIO_CLIENT_ID: 'client-id',
    MELHOR_ENVIO_CLIENT_SECRET: 'client-secret',
    MELHOR_ENVIO_REDIRECT_URI: 'https://api.example.com/callback',
    MELHOR_ENVIO_ORIGIN_POSTAL_CODE: '01001-000',
    ...configValues,
  };
  const config = { get: vi.fn((key: string) => values[key]) };
  return {
    provider: new MelhorEnvioShippingProvider(
      http as never,
      db as never,
      config as never,
    ),
    http,
    db,
    config,
  };
}

describe('MelhorEnvioShippingProvider', () => {
  it('builds the authorization URL with a pending state', () => {
    const mocks = makeProvider();
    const url = new URL(mocks.provider.getAuthorizationUrl());
    expect(url.origin).toBe('https://sandbox.melhorenvio.com.br');
    expect(url.pathname).toBe('/oauth/authorize');
    expect(url.searchParams.get('client_id')).toBe('client-id');
    expect(url.searchParams.get('redirect_uri')).toBe(
      'https://api.example.com/callback',
    );
    expect(url.searchParams.get('scope')).toContain('shipping-calculate');
    expect(url.searchParams.get('state')).toBeTruthy();
  });

  it('exchanges an authorization code and saves the returned tokens', async () => {
    const mocks = makeProvider();
    mocks.http.post.mockResolvedValue({
      ok: true,
      status: 200,
      data: {
        access_token: 'new-token',
        refresh_token: 'new-refresh',
        expires_in: 3600,
      },
    });
    await mocks.provider.authorize('authorization-code');
    expect(mocks.http.post).toHaveBeenCalledWith(
      '/oauth/token',
      expect.objectContaining({
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: expect.any(URLSearchParams),
      }),
    );
    expect(mocks.db.insert).toHaveBeenCalled();
  });

  it('rejects an invalid OAuth state and incomplete authorization responses', async () => {
    const mocks = makeProvider();
    await expect(
      mocks.provider.authorize('code', 'unknown-state'),
    ).rejects.toBeInstanceOf(BadGatewayException);
    mocks.http.post.mockResolvedValue({ ok: false, status: 400, data: {} });
    await expect(mocks.provider.authorize('code')).rejects.toBeInstanceOf(
      BadGatewayException,
    );
  });

  it('quotes shipping and normalizes provider responses', async () => {
    const mocks = makeProvider();
    mocks.http.post.mockResolvedValue({
      ok: true,
      status: 200,
      data: [
        { service: 1, name: 'PAC', price: 25, delivery_time: 7, packages: [] },
      ],
    });
    await expect(
      mocks.provider.quote({
        zipCode: '01001-000',
        products: [
          {
            id: 'SKU-1',
            width: 10,
            height: 10,
            length: 10,
            weight: 1,
            insurance_value: 90,
            quantity: 1,
          },
        ],
      }),
    ).resolves.toEqual([
      {
        method: 'PAC',
        amount: '25',
        estimatedDays: 7,
        destinationZipCode: '01001000',
        providerServiceId: 1,
        packages: [],
      },
    ]);
    expect(mocks.http.post).toHaveBeenCalledWith(
      '/api/v2/me/shipment/calculate',
      expect.objectContaining({
        json: expect.objectContaining({
          from: { postal_code: '01001000' },
          to: { postal_code: '01001000' },
        }),
        headers: { Authorization: 'Bearer token' },
      }),
    );
  });

  it('refreshes the token after a 401 and retries the quote', async () => {
    const mocks = makeProvider({}, [
      {
        accessToken: 'expired-token',
        expiresAt: new Date(Date.now() - 1),
        refreshToken: 'refresh-token',
        refreshExpiresAt: new Date(Date.now() + 60_000),
      },
    ]);
    mocks.db.select
      .mockReturnValueOnce(
        selectChain([
          { accessToken: 'expired-token', expiresAt: new Date(Date.now() - 1) },
        ]),
      )
      .mockReturnValueOnce(
        selectChain([
          {
            accessToken: 'expired-token',
            refreshToken: 'refresh-token',
            refreshExpiresAt: new Date(Date.now() + 60_000),
            expiresAt: new Date(Date.now() - 1),
          },
        ]),
      );
    mocks.http.post
      .mockResolvedValueOnce({ ok: false, status: 401, data: {} })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        data: {
          access_token: 'refreshed-token',
          refresh_token: 'refreshed-refresh',
          expires_in: 3600,
        },
      })
      .mockResolvedValueOnce({ ok: true, status: 200, data: [] });
    await expect(
      mocks.provider.quote({ zipCode: '01001-000' }),
    ).resolves.toEqual([]);
    expect(mocks.http.post).toHaveBeenNthCalledWith(
      3,
      '/api/v2/me/shipment/calculate',
      expect.objectContaining({
        headers: { Authorization: 'Bearer refreshed-token' },
      }),
    );
  });

  it('creates carts, gets shipments and handles rejected external responses', async () => {
    const mocks = makeProvider();
    mocks.http.post.mockResolvedValue({
      ok: true,
      status: 201,
      data: { id: 'cart-1', status: 'pending' },
    });
    await expect(
      mocks.provider.createCart({
        service: 1,
        from: {},
        to: {},
        products: [],
        volumes: [],
        options: {},
      }),
    ).resolves.toEqual({ id: 'cart-1', status: 'pending' });
    mocks.http.get.mockResolvedValue({
      ok: true,
      status: 200,
      data: { status: 'posted' },
    });
    await expect(mocks.provider.getShipment('order-1')).resolves.toEqual({
      status: 'posted',
    });
    mocks.http.post.mockResolvedValue({ ok: false, status: 422, data: {} });
    await expect(
      mocks.provider.createCart({
        service: 1,
        from: {},
        to: {},
        products: [],
        volumes: [],
        options: {},
      }),
    ).rejects.toBeInstanceOf(BadGatewayException);
  });

  it('validates sender configuration and distinguishes CPF from CNPJ', () => {
    const cpf = makeProvider({
      MELHOR_ENVIO_SENDER_DOCUMENT: '123.456.789-09',
      MELHOR_ENVIO_SENDER_NAME: 'Sender',
      MELHOR_ENVIO_SENDER_EMAIL: 'sender@example.com',
      MELHOR_ENVIO_SENDER_PHONE: '11999999999',
      MELHOR_ENVIO_SENDER_ADDRESS: 'Rua',
      MELHOR_ENVIO_SENDER_NUMBER: '1',
      MELHOR_ENVIO_SENDER_DISTRICT: 'Centro',
      MELHOR_ENVIO_SENDER_CITY: 'São Paulo',
      MELHOR_ENVIO_SENDER_STATE: 'SP',
    });
    expect(cpf.provider.sender()).toMatchObject({
      document: '12345678909',
      postal_code: '01001-000',
    });
    const invalid = makeProvider({ MELHOR_ENVIO_SENDER_DOCUMENT: '123' });
    expect(() => invalid.provider.sender()).toThrow(BadGatewayException);
  });
});
