import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CreateCategoryService } from '@modules/categories/contexts/create/create.service';
import { DeleteCategoryService } from '@modules/categories/contexts/delete/delete.service';
import { FindBySlugService } from '@modules/categories/contexts/findBySlug/findBySlug.service';
import { ListService } from '@modules/categories/contexts/list/list.service';
import { UpdateCategoryService } from '@modules/categories/contexts/update/update.service';

const category = {
    id: 'category-1',
    name: 'Electronics',
    slug: 'electronics',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
};

describe('Category services', () => {
    it('creates a category with a generated slug', async () => {
        const repository = {
            findBySlug: vi.fn().mockResolvedValue(undefined),
            create: vi.fn().mockResolvedValue(category),
        };
        const service = new CreateCategoryService(repository as never);

        await expect(service.execute({ name: 'Electronics', isActive: true })).resolves.toBe(category);
        expect(repository.create).toHaveBeenCalledWith({
            name: 'Electronics',
            slug: 'electronics',
            isActive: true,
        });
    });

    it('rejects duplicate category slugs', async () => {
        const repository = { findBySlug: vi.fn().mockResolvedValue(category), create: vi.fn() };
        const service = new CreateCategoryService(repository as never);

        await expect(service.execute({ name: 'Electronics', isActive: true }))
            .rejects.toBeInstanceOf(ConflictException);
    });

    it('returns a category by slug and rejects missing categories', async () => {
        const repository = { findBySlug: vi.fn().mockResolvedValue(category) };
        const service = new FindBySlugService(repository as never);
        await expect(service.execute('electronics')).resolves.toBe(category);

        repository.findBySlug.mockResolvedValue(undefined);
        await expect(service.execute('missing')).rejects.toBeInstanceOf(NotFoundException);
    });

    it('updates the category and checks the new slug for conflicts', async () => {
        const repository = {
            findBySlug: vi.fn().mockResolvedValue(undefined),
            update: vi.fn().mockResolvedValue(category),
        };
        const service = new UpdateCategoryService(repository as never);

        await service.execute('category-1', { name: 'Home Appliances', isActive: false });
        expect(repository.update).toHaveBeenCalledWith('category-1', {
            name: 'Home Appliances',
            slug: 'home-appliances',
            isActive: false,
        });

        repository.findBySlug.mockResolvedValue(category);
        await expect(service.execute('category-1', { name: 'Electronics' }))
            .resolves.toBe(category);

        repository.findBySlug.mockResolvedValue({ ...category, id: 'category-2' });
        await expect(service.execute('category-1', { name: 'Electronics' }))
            .rejects.toBeInstanceOf(ConflictException);
    });

    it('deletes only an existing category', async () => {
        const repository = {
            findById: vi.fn().mockResolvedValue(category),
            countProducts: vi.fn().mockResolvedValue(0),
            delete: vi.fn().mockResolvedValue(undefined),
        };
        const service = new DeleteCategoryService(repository as never);
        await service.execute('category-1');
        expect(repository.delete).toHaveBeenCalledWith('category-1');

        repository.findById.mockResolvedValue(undefined);
        await expect(service.execute('missing')).rejects.toBeInstanceOf(NotFoundException);

        repository.findById.mockResolvedValue(category);
        repository.countProducts.mockResolvedValue(1);
        await expect(service.execute(category.id)).rejects.toBeInstanceOf(ConflictException);
        expect(repository.delete).toHaveBeenCalledTimes(1);
    });

    it('forces inactive-category filtering for non-admin users', async () => {
        const repository = { list: vi.fn().mockResolvedValue({ page: 1, pageSize: 10, content: [] }) };
        const authContext = { user: { role: 'USER' } };
        const service = new ListService(repository as never, authContext as never);

        await service.execute({ page: 1, pageSize: 10, isActive: false, name: '' });
        expect(repository.list).toHaveBeenCalledWith(
            { page: 1, pageSize: 10 },
            { isActive: true, name: '' },
        );
    });
});
