import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  api,
  authenticated,
  closeIntegrationContext,
  createIntegrationContext,
  type IntegrationContext,
} from './support/test-app';

describe('Main application flows', () => {
  let context: IntegrationContext;
  let customerEmail: string;
  let customerCookie: string;
  let categoryId: string;
  let productId: string;
  let percentageVariantId: string;
  let fixedVariantId: string;
  let archivedVariantId: string;
  let couponCode: string;
  const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const productName = `Integration Flow Product ${runId}`;
  const productSlug = productName.toLowerCase().replaceAll(' ', '-');

  beforeAll(async () => {
    context = await createIntegrationContext();
  }, 30_000);

  afterAll(async () => {
    if (!context) return;

    if (customerEmail) {
      await context.pool.query(
        'DELETE FROM orders WHERE user_id IN (SELECT id FROM users WHERE email = $1)',
        [customerEmail],
      );
      await context.pool.query(
        'DELETE FROM sessions WHERE user_id IN (SELECT id::text FROM users WHERE email = $1)',
        [customerEmail],
      );
      await context.pool.query('DELETE FROM users WHERE email = $1', [
        customerEmail,
      ]);
    }

    await closeIntegrationContext(context, {
      productIds: productId ? [productId] : [],
      categoryIds: categoryId ? [categoryId] : [],
    });
  });

  describe('Admin Flow', () => {
    it('creates a product, image, promotional variants and coupon', async () => {
      const category = await authenticated(
        request(context.server).post(api('/categories')),
        context.sessionCookie,
      ).send({ name: `Integration Flow Category ${runId}`, isActive: true });
      expect(category.status).toBe(201);
      categoryId = category.body.id;

      const product = await authenticated(
        request(context.server).post(api('/products')),
        context.sessionCookie,
      ).send({
        name: productName,
        description:
          'Product used by the complete admin and customer integration flow.',
        status: 'ACTIVE',
        price: 100,
        stock: 20,
        discount: 20,
        discountType: 'PERCENTAGE',
        attributes: { promotion: 'percentage' },
        categoryId,
      });
      expect(product.status).toBe(201);
      productId = product.body.id;
      percentageVariantId = product.body.variants[0].id;
      expect(product.body.status).toBe('ACTIVE');
      expect(product.body.variants[0]).toMatchObject({
        status: 'ACTIVE',
        price: '100.00',
        discount: '20.00',
        discountType: 'PERCENTAGE',
      });

      const image = await authenticated(
        request(context.server).post(api(`/products/${productId}/images`)),
        context.sessionCookie,
      ).send({
        key: `DEV/images/${productId}/flow-product.webp`,
        url: `https://cdn.example.com/DEV/images/${productId}/flow-product.webp`,
        variantId: percentageVariantId,
        altText: 'Flow product image',
        position: 0,
      });
      expect(image.status).toBe(201);

      const fixed = await authenticated(
        request(context.server).post(api(`/products/${productId}/variants`)),
        context.sessionCookie,
      ).send({
        name: 'Fixed discount variant',
        price: 100,
        stock: 20,
        discount: 15,
        discountType: 'FIXED',
        status: 'ACTIVE',
        attributes: { promotion: 'fixed' },
      });
      expect(fixed.status).toBe(201);
      fixedVariantId = fixed.body.id;
      expect(fixed.body).toMatchObject({
        status: 'ACTIVE',
        price: '100.00',
        discount: '15.00',
        discountType: 'FIXED',
      });

      const archived = await authenticated(
        request(context.server).post(api(`/products/${productId}/variants`)),
        context.sessionCookie,
      ).send({
        name: 'Archived variant',
        price: 100,
        stock: 20,
        discount: 0,
        discountType: 'PERCENTAGE',
        status: 'ARCHIVED',
      });
      expect(archived.status).toBe(201);
      archivedVariantId = archived.body.id;
      expect(archived.body.status).toBe('ARCHIVED');

      couponCode = `FLOW${Date.now()}`;
      const coupon = await authenticated(
        request(context.server).post(api('/coupons')),
        context.sessionCookie,
      ).send({
        code: couponCode,
        discountType: 'PERCENTAGE',
        discountValue: 10,
        minimumSubtotal: 0,
        maxUses: 3,
        active: true,
      });
      expect(coupon.status).toBe(201);
      expect(coupon.body).toMatchObject({
        code: couponCode,
        discountType: 'PERCENTAGE',
      });
    });
  });

  describe('Customer Flow', () => {
    beforeAll(async () => {
      customerEmail = `integration-customer-${runId}@example.com`;
      const signUp = await request(context.server)
        .post(api('/auth/sign-up'))
        .send({
          name: 'Integration Customer',
          email: customerEmail,
          password: 'password123',
        });
      expect(signUp.status).toBe(201);

      const signIn = await request(context.server)
        .post(api('/auth/sign-in'))
        .send({
          email: customerEmail,
          password: 'password123',
        });
      expect(signIn.status).toBe(200);
      customerCookie = Array.isArray(signIn.headers['set-cookie'])
        ? signIn.headers['set-cookie'].join('; ')
        : (signIn.headers['set-cookie'] ?? '');
    });

    it('lists the active product and buys percentage, fixed and coupon prices correctly', async () => {
      const list = await request(context.server)
        .get(api('/products'))
        .query({ page: 1, pageSize: 20, name: productName });
      expect(list.status).toBe(200);
      const listedProduct = list.body.content.find(
        (item: { id: string }) => item.id === productId,
      );
      expect(listedProduct).toMatchObject({ id: productId, status: 'ACTIVE' });
      expect(listedProduct.variants).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: percentageVariantId,
            status: 'ACTIVE',
          }),
          expect.objectContaining({ id: fixedVariantId, status: 'ACTIVE' }),
        ]),
      );
      expect(listedProduct.variants).not.toEqual(
        expect.arrayContaining([
          expect.objectContaining({ id: archivedVariantId }),
        ]),
      );

      const shippingAddress = {
        recipientName: 'Integration Customer',
        zipCode: '01001-000',
        street: 'Rua Teste',
        number: '10',
        neighborhood: 'Centro',
        city: 'São Paulo',
        state: 'SP',
      };
      const payment = {
        method: 'PIX',
        installments: 1,
        payerEmail: customerEmail,
        payerDocument: '12345678909',
      };

      const percentageOrder = await authenticated(
        request(context.server).post(api('/orders/checkout')),
        customerCookie,
      )
        .set('Idempotency-Key', `flow-percentage-${runId}`)
        .send({
          items: [{ variantId: percentageVariantId, quantity: 1 }],
          shippingAddress,
          shippingMethod: 'STANDARD',
          payment,
        });
      expect(percentageOrder.status).toBe(201);
      expect(percentageOrder.body).toMatchObject({
        subtotal: '80.00',
        discountAmount: '20.00',
        couponDiscountAmount: '0.00',
        shippingAmount: '15.00',
        totalAmount: '95.00',
      });

      const fixedOrder = await authenticated(
        request(context.server).post(api('/orders/checkout')),
        customerCookie,
      )
        .set('Idempotency-Key', `flow-fixed-${runId}`)
        .send({
          items: [{ variantId: fixedVariantId, quantity: 1 }],
          shippingAddress,
          shippingMethod: 'STANDARD',
          payment,
        });
      expect(fixedOrder.status).toBe(201);
      expect(fixedOrder.body).toMatchObject({
        subtotal: '85.00',
        discountAmount: '15.00',
        couponDiscountAmount: '0.00',
        shippingAmount: '15.00',
        totalAmount: '100.00',
      });

      const couponOrder = await authenticated(
        request(context.server).post(api('/orders/checkout')),
        customerCookie,
      )
        .set('Idempotency-Key', `flow-coupon-${runId}`)
        .send({
          items: [{ variantId: percentageVariantId, quantity: 1 }],
          couponCode,
          shippingAddress,
          shippingMethod: 'STANDARD',
          payment,
        });
      expect(couponOrder.status).toBe(201);
      expect(couponOrder.body).toMatchObject({
        subtotal: '80.00',
        discountAmount: '28.00',
        couponCode,
        couponDiscountAmount: '8.00',
        shippingAmount: '15.00',
        totalAmount: '87.00',
      });
    });

    it('cannot buy an archived variant', async () => {
      const response = await authenticated(
        request(context.server).post(api('/orders/checkout')),
        customerCookie,
      )
        .set('Idempotency-Key', `flow-archived-${runId}`)
        .send({
          items: [{ variantId: archivedVariantId, quantity: 1 }],
          shippingAddress: {
            recipientName: 'Integration Customer',
            zipCode: '01001-000',
            street: 'Rua Teste',
            number: '10',
            neighborhood: 'Centro',
            city: 'São Paulo',
            state: 'SP',
          },
          shippingMethod: 'STANDARD',
          payment: {
            method: 'PIX',
            installments: 1,
            payerEmail: customerEmail,
            payerDocument: '12345678909',
          },
        });
      expect(response.status).toBe(404);
    });
  });
});
