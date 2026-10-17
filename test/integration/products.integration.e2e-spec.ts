import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { api, authenticated, closeIntegrationContext, createIntegrationContext, type IntegrationContext } from './support/test-app';

describe('Products HTTP integration', () => {
    let context: IntegrationContext;
    let categoryId: string;
    let secondCategoryId: string;
    let productId: string;
    let productSku: string;
    let variantId: string;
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
                categoryIds: [categoryId, secondCategoryId].filter(Boolean),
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
        productSku = response.body.sku;
        variantId = response.body.variants[0].id;
        expect(response.body.variants[0].sku).toEqual(expect.stringContaining(response.body.sku));
    });

    it('updates product data, categories and variant data', async () => {
        const secondCategory = await authenticated(request(context.server).post(api('/categories')), context.sessionCookie)
            .send({ name: `Second Product Category ${runId}`, isActive: true });
        expect(secondCategory.status).toBe(201);
        secondCategoryId = secondCategory.body.id;

        const updatedProduct = await authenticated(
            request(context.server).patch(api(`/products/${productId}`)),
            context.sessionCookie,
        ).send({
            name: `${productName} Updated`,
            categoryIds: [categoryId, secondCategoryId],
        });
        expect(updatedProduct.status).toBe(200);
        expect(updatedProduct.body.categories).toHaveLength(2);

        const updatedVariant = await authenticated(
            request(context.server).patch(api(`/products/${productId}/variants/${variantId}`)),
            context.sessionCookie,
        ).send({
            price: 59.99,
            stock: 20,
            attributes: { color: 'red', size: 'm' },
        });
        expect(updatedVariant.status).toBe(200);
        expect(updatedVariant.body.price).toBe('59.99');
        expect(updatedVariant.body.attributes).toEqual({ color: 'red', size: 'm' });
    });

    it('lists complete products with pagination and category filter', async () => {
        const response = await request(context.server)
            .get(api('/products'))
            .query({ page: 1, pageSize: 10, categoryId: secondCategoryId });

        expect(response.status).toBe(200);
        expect(response.body.page).toBe(1);
        expect(response.body.pageSize).toBe(10);
        expect(response.body.content).toEqual(expect.arrayContaining([
            expect.objectContaining({
                id: productId,
                categories: expect.arrayContaining([
                    expect.objectContaining({ id: secondCategoryId }),
                ]),
                variants: expect.any(Array),
                images: expect.any(Array),
            }),
        ]));
    });

    it('saves an uploaded image and deletes it from storage and database', async () => {
        const key = `DEV/images/${productId}/product-image.webp`;
        const created = await authenticated(
            request(context.server).post(api(`/products/${productId}/images`)),
            context.sessionCookie,
        ).send({
            key,
            url: `https://cdn.example.com/${key}`,
            variantId: variantId,
            altText: 'Product image',
            position: 1,
        });

        expect(created.status).toBe(201);
        expect(created.body.key).toBe(key);

        const deleted = await authenticated(
            request(context.server).delete(api(`/products/${productId}/images/${created.body.id}`)),
            context.sessionCookie,
        );
        expect(deleted.status).toBe(204);
        expect(context.deletedImageKeys).toContain(key);

        const count = await context.pool.query(
            'SELECT count(*)::int AS count FROM product_images WHERE id = $1',
            [created.body.id],
        );
        expect(count.rows[0].count).toBe(0);
    });

    it('shows only active products publicly regardless of the requested status', async () => {
        const archived = await authenticated(
            request(context.server).patch(api(`/products/${productId}`)),
            context.sessionCookie,
        ).send({ status: 'ARCHIVED' });
        expect(archived.status).toBe(200);

        const publicList = await request(context.server)
            .get(api('/products'))
            .query({ status: 'ARCHIVED' });
        expect(publicList.status).toBe(200);
        expect(publicList.body.content).not.toEqual(expect.arrayContaining([
            expect.objectContaining({ id: productId }),
        ]));

        const adminList = await authenticated(
            request(context.server).get(api('/products')).query({ status: 'ARCHIVED' }),
            context.sessionCookie,
        );
        expect(adminList.status).toBe(200);
        expect(adminList.body.content).toEqual(expect.arrayContaining([
            expect.objectContaining({ id: productId, status: 'ARCHIVED' }),
        ]));
    });

    it('hides archived products by slug from visitors but allows admins to find them', async () => {
        const visitor = await request(context.server).get(api(`/products/${productSlug}`));
        expect(visitor.status).toBe(404);

        const admin = await authenticated(
            request(context.server).get(api(`/products/${productSlug}`)),
            context.sessionCookie,
        );
        expect(admin.status).toBe(200);
        expect(admin.body.id).toBe(productId);
        expect(admin.body.status).toBe('ARCHIVED');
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

    it('adds a variant to an existing product', async () => {
        const response = await authenticated(
            request(context.server).post(api(`/products/${productId}/variants`)),
            context.sessionCookie,
        ).send({
            price: 79.9,
            stock: 8,
            discount: 5,
        });

        expect(response.status).toBe(201);
        expect(response.body.productId).toBe(productId);
        expect(response.body.name).toBe(`${productName} Updated`);
        expect(response.body.sku).toBe(`${productSku}-2`);
        expect(response.body.price).toBe('79.90');
        expect(response.body.attributes).toEqual({});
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

    it('deletes a variant and its images', async () => {
        const imageId = randomUUID();
        await context.pool.query(
            `INSERT INTO product_images (id, product_id, variant_id, url, key, position)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [imageId, productId, variantId, 'https://example.com/variant.png', `DEV/images/${productId}/variant.png`, 0],
        );

        const deleted = await authenticated(
            request(context.server).delete(api(`/products/${productId}/variants/${variantId}`)),
            context.sessionCookie,
        );
        expect(deleted.status).toBe(204);

        const imageCount = await context.pool.query(
            'SELECT count(*)::int AS count FROM product_images WHERE id = $1',
            [imageId],
        );
        const variantCount = await context.pool.query(
            'SELECT count(*)::int AS count FROM product_variants WHERE id = $1',
            [variantId],
        );
        expect(imageCount.rows[0].count).toBe(0);
        expect(variantCount.rows[0].count).toBe(0);
        expect(context.deletedImageKeys).toContain(`DEV/images/${productId}/variant.png`);
    });

    it('deletes a product and cascades its related records', async () => {
        const extraVariantId = randomUUID();
        const extraImageId = randomUUID();
        const extraSku = `TEST-${randomUUID()}`;
        await context.pool.query(
            `INSERT INTO product_variants
                (id, product_id, name, description, sku, price, status, stock, discount, attributes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
            [extraVariantId, productId, 'Extra Variant', 'Extra variant for cascade test', extraSku, '10.00', 'ACTIVE', 1, 0, {}],
        );
        await context.pool.query(
            `INSERT INTO product_images (id, product_id, variant_id, url, key, position)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [extraImageId, productId, extraVariantId, 'https://example.com/product.png', `DEV/images/${productId}/product.png`, 0],
        );

        const deleted = await authenticated(
            request(context.server).delete(api(`/products/${productId}`)),
            context.sessionCookie,
        );
        expect(deleted.status).toBe(204);

        const counts = await context.pool.query(`
            SELECT
                (SELECT count(*) FROM products WHERE id = $1)::int AS products,
                (SELECT count(*) FROM product_variants WHERE product_id = $1)::int AS variants,
                (SELECT count(*) FROM product_categories WHERE product_id = $1)::int AS categories,
                (SELECT count(*) FROM product_images WHERE product_id = $1)::int AS images
        `, [productId]);
        expect(counts.rows[0]).toEqual({ products: 0, variants: 0, categories: 0, images: 0 });
        expect(context.deletedImageKeys).toContain(`DEV/images/${productId}/product.png`);
        productId = '';
    });
});
