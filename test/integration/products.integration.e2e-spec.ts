import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { api, authenticated, closeIntegrationContext, createIntegrationContext, type IntegrationContext } from './support/test-app';

describe('Products HTTP integration', () => {
    let context: IntegrationContext;
    let categoryId: string;
    let productId: string;
    const runId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const categoryName = `Integration Product Category ${runId}`;
    const productName = `Integration Product ${runId}`;
    const productSlug = productName.toLowerCase().replaceAll(' ', '-');

    beforeAll(async () => {
        context = await createIntegrationContext();
        const category = await authenticated(request(context.server).post(api('/categories')), context.sessionCookie)
            .send({ name: categoryName, isActive: true });
        expect(category.status).toBe(201);
        categoryId = category.body.id;
    }, 30_000);

    afterAll(async () => {
        if (context) {
            await closeIntegrationContext(context, {
                productIds: productId ? [productId] : [],
                categoryIds: categoryId ? [categoryId] : [],
            });
        }
    });

    it('creates a complete product aggregate with a normal browser payload', async () => {
        const response = await authenticated(request(context.server).post(api('/products')), context.sessionCookie)
            .send({
                name: productName,
                description: 'A product created through the real HTTP integration flow.',
                slug: productSlug,
                status: 'ACTIVE',
                price: 49.9,
                stock: 12,
                discount: 0,
                attributes: { color: 'blue', size: 'm' },
                categoryId,
            });

        expect(response.status).toBe(201);
        productId = response.body.id;
        expect(response.body.variants[0].sku).toEqual(expect.stringContaining(response.body.sku));
    });

    it('returns 409 for a duplicate product slug', async () => {
        const response = await authenticated(request(context.server).post(api('/products')), context.sessionCookie)
            .send({
                name: productName,
                description: 'A duplicate product should be rejected.',
                slug: productSlug,
                status: 'ACTIVE',
                price: 49.9,
                stock: 1,
                discount: 0,
                attributes: {},
                categoryId,
            });

        expect(response.status).toBe(409);
    });

    it('returns 400 for a missing category', async () => {
        const response = await authenticated(request(context.server).post(api('/products')), context.sessionCookie)
            .send({
                name: `Invalid Category Product ${runId}`,
                description: 'This product should not be persisted in the database.',
                slug: `invalid-category-${runId}`,
                status: 'ACTIVE',
                price: 10,
                stock: 1,
                discount: 0,
                attributes: {},
                categoryId: '00000000-0000-0000-0000-000000000000',
            });
        expect(response.status).toBe(400);
    });
});
