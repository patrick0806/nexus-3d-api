import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CreateProductService } from '@modules/products/contexts/create/create.service';
import { FindBySlugService } from '@modules/products/contexts/findBySlug/findBySlug.service';

const input = {
    name: 'Blue Shirt',
    description: 'A blue shirt with a long enough description.',
    slug: 'ignored-slug',
    status: 'ACTIVE' as const,
    price: 99.9,
    stock: 10,
    discount: 5,
    attributes: { color: 'blue', size: 'm' },
    categoryId: 'category-1',
};

const product = {
    id: 'product-1',
    name: input.name,
    description: input.description,
    slug: 'blue-shirt',
    sku: 'BLUE-SHIRT-ABC12345',
    status: 'ACTIVE',
    createdAt: new Date(),
    updatedAt: new Date(),
};

function makeCreateService(overrides: Record<string, unknown> = {}) {
    const productRepository = {
        findBySlug: vi.fn().mockResolvedValue(undefined),
        findBySku: vi.fn().mockResolvedValue(undefined),
        create: vi.fn().mockResolvedValue(product),
        findById: vi.fn().mockResolvedValue({ ...product, categories: [], variants: [], images: [] }),
        ...overrides,
    };
    const variantRepository = {
        findBySku: vi.fn().mockResolvedValue(undefined),
        create: vi.fn().mockResolvedValue({ id: 'variant-1' }),
    };
    const categoryRepository = {
        findById: vi.fn().mockResolvedValue({ id: input.categoryId }),
    };
    const pcRepository = { create: vi.fn().mockResolvedValue(undefined) };
    const tx = {};
    const db = { transaction: vi.fn(async (callback: (value: unknown) => Promise<void>) => callback(tx)) };
    const service = new CreateProductService(
        db as never,
        productRepository as never,
        variantRepository as never,
        categoryRepository as never,
        pcRepository as never,
    );
    return { service, db, productRepository, variantRepository, categoryRepository, pcRepository, tx };
}

describe('Product services', () => {
    it('creates the product, category association and variation in one transaction', async () => {
        const mocks = makeCreateService();

        await mocks.service.execute(input);

        expect(mocks.db.transaction).toHaveBeenCalledTimes(1);
        expect(mocks.productRepository.create).toHaveBeenCalledWith(
            expect.objectContaining({ slug: 'blue-shirt', sku: expect.stringMatching(/^BLUE-SHIRT-/) }),
            mocks.tx,
        );
        expect(mocks.pcRepository.create).toHaveBeenCalledWith(
            { productId: product.id, categoryId: input.categoryId },
            mocks.tx,
        );
        expect(mocks.variantRepository.create).toHaveBeenCalledWith(
            expect.objectContaining({
                productId: product.id,
                sku: expect.stringMatching(/^BLUE-SHIRT-.*-COLOR-BLUE-SIZE-M$/),
                attributes: input.attributes,
                stock: input.stock,
                discount: input.discount,
            }),
            mocks.tx,
        );
    });

    it('rejects a duplicate product slug before opening a transaction', async () => {
        const mocks = makeCreateService({ findBySlug: vi.fn().mockResolvedValue(product) });

        await expect(mocks.service.execute(input)).rejects.toBeInstanceOf(ConflictException);
        expect(mocks.db.transaction).not.toHaveBeenCalled();
    });

    it('rejects an unknown category before opening a transaction', async () => {
        const mocks = makeCreateService();
        mocks.categoryRepository.findById.mockResolvedValue(undefined);

        await expect(mocks.service.execute(input)).rejects.toBeInstanceOf(BadRequestException);
        expect(mocks.db.transaction).not.toHaveBeenCalled();
    });

    it('rejects after three SKU conflicts', async () => {
        const mocks = makeCreateService({ findBySku: vi.fn().mockResolvedValue(product) });
        mocks.variantRepository.findBySku.mockResolvedValue({ id: 'variant-existing' });

        await expect(mocks.service.execute(input)).rejects.toBeInstanceOf(ConflictException);
        expect(mocks.productRepository.findBySku.mock.calls.length).toBeGreaterThanOrEqual(3);
        expect(mocks.db.transaction).not.toHaveBeenCalled();
    });

    it('creates a product without attributes and uses an empty attribute object', async () => {
        const mocks = makeCreateService();
        await mocks.service.execute({ ...input, attributes: undefined });

        expect(mocks.variantRepository.create).toHaveBeenCalledWith(
            expect.objectContaining({ attributes: {} }),
            mocks.tx,
        );
    });

    it('returns the complete product when searching by slug', async () => {
        const completeProduct = { ...product, categories: [], variants: [], images: [] };
        const repository = { findBySlug: vi.fn().mockResolvedValue(completeProduct) };
        const service = new FindBySlugService(repository as never, { user: { role: 'ADMIN' } } as never);

        await expect(service.execute(product.slug)).resolves.toBe(completeProduct);
        repository.findBySlug.mockResolvedValue(undefined);
        await expect(service.execute('missing')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('hides archived products from anonymous users but allows admins to find them', async () => {
        const archivedProduct = { ...product, status: 'ARCHIVED', categories: [], variants: [], images: [] };
        const repository = { findBySlug: vi.fn().mockResolvedValue(archivedProduct) };
        const anonymousService = new FindBySlugService(repository as never, { user: null } as never);
        const adminService = new FindBySlugService(repository as never, { user: { role: 'ADMIN' } } as never);

        await expect(anonymousService.execute(product.slug)).rejects.toBeInstanceOf(NotFoundException);
        await expect(adminService.execute(product.slug)).resolves.toBe(archivedProduct);
    });
});
