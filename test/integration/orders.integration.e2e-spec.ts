import request from 'supertest';
import { beforeAll, afterAll, describe, expect, it } from 'vitest';
import {
  api,
  authenticated,
  closeIntegrationContext,
  createIntegrationContext,
  type IntegrationContext,
} from './support/test-app';

describe('Orders HTTP integration', () => {
  let context: IntegrationContext;
  let variantId: string;
  let productId: string;
  let categoryId: string;
  let createdOrderId: string;
  let createdOrderNumber: string;

  beforeAll(async () => {
    context = await createIntegrationContext();
    const category = await context.pool.query(
      `INSERT INTO categories (name, slug, is_active) VALUES ($1, $2, true) RETURNING id`,
      [
        `Integration Order Category ${Date.now()}`,
        `integration-order-${Date.now()}`,
      ],
    );
    categoryId = category.rows[0].id;
    const product = await context.pool.query(
      `INSERT INTO products (name, description, slug, sku, status) VALUES ($1, $2, $3, $4, 'ACTIVE') RETURNING id`,
      [
        `Integration Order Product ${Date.now()}`,
        'Product for order tests',
        `integration-order-product-${Date.now()}`,
        `ORDER-${Date.now()}`,
      ],
    );
    productId = product.rows[0].id;
    const variant = await context.pool.query(
      `INSERT INTO product_variants (product_id, name, description, sku, price, status, stock, discount, attributes)
             VALUES ($1, 'Standard', 'Standard variant', $2, '49.90', 'ACTIVE', 0, 0, '{}') RETURNING id`,
      [productId, `ORDER-VARIANT-${Date.now()}`],
    );
    variantId = variant.rows[0].id;
  }, 30_000);

  afterAll(async () => {
    if (context)
      await closeIntegrationContext(context, {
        productIds: [productId],
        categoryIds: [categoryId],
      });
  });

  it('returns a public shipping quote', async () => {
    const response = await request(context.server)
      .post(api('/shipping/quote'))
      .send({
        zipCode: '01001-000',
        items: [{ variantId, quantity: 1 }],
      });
    expect(response.status).toBe(200);
    expect(response.body).toEqual([
      expect.objectContaining({ amount: '25.00', method: 'STANDARD' }),
    ]);
  });

  it('creates one checkout order and replays the same result for a retry', async () => {
    const payload = {
      items: [{ variantId, quantity: 2 }],
      shippingMethod: 'STANDARD',
      payment: {
        method: 'PIX',
        installments: 1,
        payerEmail: 'customer@example.com',
        payerDocument: '12345678909',
      },
      shippingAddress: {
        recipientName: 'Integration Customer',
        zipCode: '01001-000',
        street: 'Rua Teste',
        number: '10',
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'SP',
      },
    };
    const key = `integration-order-${Date.now()}`;
    const first = await authenticated(
      request(context.server).post(api('/orders/checkout')),
      context.sessionCookie,
    )
      .set('Idempotency-Key', key)
      .send(payload);
    expect(first.status).toBe(201);
    createdOrderId = first.body.id;
    createdOrderNumber = first.body.orderNumber;
    expect(first.body.status).toBe('PENDING_PAYMENT');
    expect(first.body.payment.status).toBe('PENDING');
    expect(first.body.shippingAddressSnapshot.street).toBe('Rua Teste');

    const replay = await authenticated(
      request(context.server).post(api('/orders/checkout')),
      context.sessionCookie,
    )
      .set('Idempotency-Key', key)
      .send(payload);
    expect(replay.status).toBe(201);
    expect(replay.headers['idempotent-replayed']).toBe('true');
    expect(replay.body.id).toBe(first.body.id);
    expect(context.paymentCalls).toHaveLength(1);

    const count = await context.pool.query(
      'SELECT count(*)::int AS count FROM orders WHERE id = $1',
      [first.body.id],
    );
    expect(count.rows[0].count).toBe(1);

    const reused = await authenticated(
      request(context.server).post(api('/orders/checkout')),
      context.sessionCookie,
    )
      .set('Idempotency-Key', key)
      .send({ ...payload, items: [{ variantId, quantity: 3 }] });
    expect(reused.status).toBe(422);
  });

  it('requires an idempotency key for checkout', async () => {
    const response = await authenticated(
      request(context.server).post(api('/orders/checkout')),
      context.sessionCookie,
    ).send({
      items: [{ variantId, quantity: 1 }],
      shippingMethod: 'STANDARD',
      payment: {
        method: 'PIX',
        installments: 1,
        payerEmail: 'customer@example.com',
        payerDocument: '12345678909',
      },
      shippingAddress: {
        recipientName: 'Integration Customer',
        zipCode: '01001-000',
        street: 'Rua Teste',
        number: '10',
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'SP',
      },
    });
    expect(response.status).toBe(400);
  });

  it('lists, finds and transitions orders for an admin', async () => {
    const list = await authenticated(
      request(context.server).get(api('/orders')),
      context.sessionCookie,
    ).query({ orderNumber: createdOrderNumber });
    expect(list.status).toBe(200);
    expect(list.body.content).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: createdOrderId,
          user: expect.objectContaining({
            name: expect.any(String),
            email: expect.any(String),
          }),
        }),
      ]),
    );

    const found = await authenticated(
      request(context.server).get(api(`/orders/${createdOrderNumber}`)),
      context.sessionCookie,
    );
    expect(found.status).toBe(200);
    expect(found.body.id).toBe(createdOrderId);
    expect(found.body.user).toEqual(
      expect.objectContaining({
        name: expect.any(String),
        email: expect.any(String),
      }),
    );

    const address = await authenticated(
      request(context.server).patch(api(`/orders/${createdOrderId}/address`)),
      context.sessionCookie,
    ).send({
      recipientName: 'Integration Customer Updated',
      zipCode: '01310-100',
      street: 'Avenida Paulista',
      number: '1000',
      neighborhood: 'Bela Vista',
      city: 'São Paulo',
      state: 'sp',
    });
    expect(address.status).toBe(200);
    expect(address.body.shippingAddressSnapshot).toEqual(
      expect.objectContaining({
        recipientName: 'Integration Customer Updated',
        zipCode: '01310-100',
        street: 'Avenida Paulista',
        state: 'SP',
      }),
    );

    const paid = await authenticated(
      request(context.server).patch(api(`/orders/${createdOrderId}/status`)),
      context.sessionCookie,
    ).send({ status: 'PAID' });
    expect(paid.status).toBe(200);
    expect(paid.body.status).toBe('PAID');
    expect(paid.body.paymentStatus).toBe('PAID');

    const completed = await authenticated(
      request(context.server).patch(api(`/orders/${createdOrderId}/status`)),
      context.sessionCookie,
    ).send({ status: 'COMPLETED' });
    expect(completed.status).toBe(200);

    const invalid = await authenticated(
      request(context.server).patch(api(`/orders/${createdOrderId}/status`)),
      context.sessionCookie,
    ).send({ status: 'PAID' });
    expect(invalid.status).toBe(409);
  });
});
