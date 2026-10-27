import { NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CreateProductImageService } from '@modules/products/contexts/createImage/create.service';
import { DeleteProductImageService } from '@modules/products/contexts/deleteImage/delete.service';
import { DeleteProductService } from '@modules/products/contexts/delete/delete.service';
import { DeleteProductVariantService } from '@modules/products/contexts/deleteVariant/delete.service';
import { OrderProductImagesService } from '@modules/products/contexts/orderImages/order.service';

const image = {
    id: 'image-1',
    productId: 'product-1',
    variantId: 'variant-1',
    url: 'https://cdn.example.com/image.webp',
    key: 'DEV/images/product-1/image.webp',
};

function makeDb() {
    const tx = {};
    return {
        tx,
        db: { transaction: vi.fn(async (callback: (executor: unknown) => Promise<unknown>) => callback(tx)) },
    };
}

describe('Product image services', () => {
    it('orders product-level images in a transaction', async () => {
        const { db, tx } = makeDb();
        const productRepository = {
            findById: vi.fn().mockResolvedValue({
                id: 'product-1',
                variants: [{ id: 'variant-1' }],
            }),
        };
        const imageRepository = {
            findAllByProductId: vi.fn().mockResolvedValue([
                { ...image, id: 'image-1', variantId: null },
                { ...image, id: 'image-2', variantId: null },
                { ...image, id: 'variant-image', variantId: 'variant-1' },
            ]),
            updatePositions: vi.fn().mockResolvedValue([
                { ...image, id: 'image-2', variantId: null, position: 0 },
                { ...image, id: 'image-1', variantId: null, position: 1 },
            ]),
        };
        const service = new OrderProductImagesService(
            db as never,
            productRepository as never,
            imageRepository as never,
        );

        await service.execute('product-1', {
            images: [
                { id: 'image-2', position: 0 },
                { id: 'image-1', position: 1 },
            ],
        });

        expect(db.transaction).toHaveBeenCalledTimes(1);
        expect(imageRepository.updatePositions).toHaveBeenCalledWith([
            { id: 'image-2', position: 0 },
            { id: 'image-1', position: 1 },
        ], tx);
    });

    it('orders only images belonging to the selected variant', async () => {
        const { db, tx } = makeDb();
        const productRepository = {
            findById: vi.fn().mockResolvedValue({ id: 'product-1', variants: [{ id: 'variant-1' }] }),
        };
        const imageRepository = {
            findAllByProductId: vi.fn().mockResolvedValue([
                { ...image, id: 'variant-image', variantId: 'variant-1' },
            ]),
            updatePositions: vi.fn().mockResolvedValue([]),
        };
        const service = new OrderProductImagesService(
            db as never,
            productRepository as never,
            imageRepository as never,
        );

        await service.execute('product-1', {
            variantId: 'variant-1',
            images: [{ id: 'variant-image', position: 3 }],
        });

        expect(imageRepository.updatePositions).toHaveBeenCalledWith(
            [{ id: 'variant-image', position: 3 }],
            tx,
        );
    });

    it('rejects an image outside the requested scope before opening a transaction', async () => {
        const { db } = makeDb();
        const productRepository = {
            findById: vi.fn().mockResolvedValue({ id: 'product-1', variants: [{ id: 'variant-1' }] }),
        };
        const imageRepository = {
            findAllByProductId: vi.fn().mockResolvedValue([
                { ...image, id: 'variant-image', variantId: 'variant-1' },
            ]),
            updatePositions: vi.fn(),
        };
        const service = new OrderProductImagesService(
            db as never,
            productRepository as never,
            imageRepository as never,
        );

        await expect(service.execute('product-1', {
            images: [{ id: 'variant-image', position: 0 }],
        })).rejects.toBeInstanceOf(NotFoundException);
        expect(db.transaction).not.toHaveBeenCalled();
    });

    it('saves an image associated with a valid product variant in a transaction', async () => {
        const { db, tx } = makeDb();
        const imageRepository = {
            findByKey: vi.fn().mockResolvedValue(undefined),
            create: vi.fn().mockResolvedValue(image),
        };
        const productRepository = {
            findById: vi.fn().mockResolvedValue({
                id: 'product-1',
                variants: [{ id: 'variant-1' }],
            }),
        };
        const service = new CreateProductImageService(
            db as never,
            productRepository as never,
            imageRepository as never,
        );

        await service.execute('product-1', {
            key: image.key,
            url: image.url,
            variantId: image.variantId,
            position: 0,
        });

        expect(db.transaction).toHaveBeenCalledTimes(1);
        expect(imageRepository.create).toHaveBeenCalledWith(
            expect.objectContaining({ productId: 'product-1', variantId: 'variant-1', key: image.key }),
            tx,
        );
    });

    it('rejects an image for a variant from another product', async () => {
        const { db } = makeDb();
        const productRepository = {
            findById: vi.fn().mockResolvedValue({ id: 'product-1', variants: [] }),
        };
        const service = new CreateProductImageService(
            db as never,
            productRepository as never,
            { findByKey: vi.fn() } as never,
        );

        await expect(service.execute('product-1', {
            key: image.key,
            url: image.url,
            variantId: 'other-variant',
            position: 0,
        })).rejects.toBeInstanceOf(NotFoundException);
        expect(db.transaction).not.toHaveBeenCalled();
    });

    it('deletes an image from S3 before deleting its database record', async () => {
        const { db, tx } = makeDb();
        const imageRepository = {
            findById: vi.fn().mockResolvedValue(image),
            delete: vi.fn().mockResolvedValue(undefined),
        };
        const imageProvider = { deleteObject: vi.fn().mockResolvedValue(undefined) };
        const service = new DeleteProductImageService(
            db as never,
            imageRepository as never,
            imageProvider as never,
        );

        await service.execute('product-1', 'image-1');

        expect(imageProvider.deleteObject).toHaveBeenCalledWith(image.key);
        expect(imageRepository.delete).toHaveBeenCalledWith('product-1', 'image-1', tx);
    });

    it('deletes all product image objects from S3 before deleting the product', async () => {
        const { db, tx } = makeDb();
        const productRepository = {
            findById: vi.fn().mockResolvedValue({ id: 'product-1' }),
            delete: vi.fn().mockResolvedValue(undefined),
        };
        const imageRepository = {
            findAllByProductId: vi.fn().mockResolvedValue([
                image,
                { ...image, id: 'image-2', key: null },
            ]),
        };
        const imageProvider = { deleteObject: vi.fn().mockResolvedValue(undefined) };
        const service = new DeleteProductService(
            db as never,
            productRepository as never,
            imageRepository as never,
            imageProvider as never,
        );

        await service.execute('product-1');

        expect(imageProvider.deleteObject).toHaveBeenCalledTimes(1);
        expect(imageProvider.deleteObject).toHaveBeenCalledWith(image.key);
        expect(productRepository.delete).toHaveBeenCalledWith('product-1', tx);
    });

    it('deletes variant image objects before deleting the variant', async () => {
        const { db, tx } = makeDb();
        const variantRepository = {
            findById: vi.fn().mockResolvedValue({ id: 'variant-1', productId: 'product-1' }),
            delete: vi.fn().mockResolvedValue(undefined),
        };
        const imageRepository = {
            findAllByVariantId: vi.fn().mockResolvedValue([image]),
            deleteAllVariant: vi.fn().mockResolvedValue(undefined),
        };
        const imageProvider = { deleteObject: vi.fn().mockResolvedValue(undefined) };
        const service = new DeleteProductVariantService(
            db as never,
            variantRepository as never,
            imageRepository as never,
            imageProvider as never,
        );

        await service.execute('product-1', 'variant-1');

        expect(imageProvider.deleteObject).toHaveBeenCalledWith(image.key);
        expect(imageRepository.deleteAllVariant).toHaveBeenCalledWith('variant-1', tx);
        expect(variantRepository.delete).toHaveBeenCalledWith('variant-1', tx);
    });
});
