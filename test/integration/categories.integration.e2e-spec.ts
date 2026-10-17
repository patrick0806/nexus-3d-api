import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { api, authenticated, closeIntegrationContext, createIntegrationContext, type IntegrationContext } from './support/test-app';

describe('Categories HTTP integration', () => {
    let context: IntegrationContext;
    const name = `Integration Category ${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const slug = name.toLowerCase().replaceAll(' ', '-');
    let categoryId: string;

    beforeAll(async () => {
        context = await createIntegrationContext();
    }, 30_000);

    afterAll(async () => {
        if (context) await closeIntegrationContext(context, { categoryIds: categoryId ? [categoryId] : [] });
    });

    it('creates and rejects a duplicate category with 409', async () => {
        const created = await authenticated(request(context.server).post(api('/categories')), context.sessionCookie)
            .send({ name, isActive: true });
        expect(created.status).toBe(201);
        categoryId = created.body.id;

        const duplicate = await authenticated(request(context.server).post(api('/categories')), context.sessionCookie)
            .send({ name, isActive: true });
        expect(duplicate.status).toBe(409);
    });

    it('lists and finds a category', async () => {
        const list = await request(context.server).get(api('/categories'));
        expect(list.status).toBe(200);
        expect(list.body.content).toEqual(expect.arrayContaining([
            expect.objectContaining({ id: categoryId }),
        ]));

        const found = await request(context.server).get(api(`/categories/${slug}`));
        expect(found.status).toBe(200);
        expect(found.body.id).toBe(categoryId);
    });

    it('updates and deletes a category', async () => {
        const updated = await authenticated(request(context.server).post(api(`/categories/${categoryId}`)), context.sessionCookie)
            .send({ name: `${name} Updated`, isActive: true });
        expect(updated.status).toBe(201);
        expect(updated.body.slug).toBe(`${slug}-updated`);

        const deleted = await authenticated(request(context.server).delete(api(`/categories/${categoryId}`)), context.sessionCookie);
        expect(deleted.status).toBe(204);
    });
});
