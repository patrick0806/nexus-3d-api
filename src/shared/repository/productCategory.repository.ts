import { productCategories, type NewProductCategory, type ProductCategory } from '@config/database/schema/product';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { PaginatedResponse, PaginationDTO } from '@shared/dtos/pagination.dto';
import { and, count, eq, SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { dbRelations } from '@config/database/schema/relations';
import type { DatabaseExecutor } from './database-executor';

@Injectable()
export class ProductCategoryRepository {
    constructor(
        @InjectDrizzle()
        private db: NodePgDatabase<typeof dbRelations>,
    ) { }

    async create(data: NewProductCategory, executor: DatabaseExecutor = this.db): Promise<ProductCategory> {
        const [saved] = await executor.insert(productCategories).values(data).returning();
        return saved;
    }

    async list(
        pagination: PaginationDTO,
        filters: { productId?: string; categoryId?: string } = {},
    ): Promise<PaginatedResponse<ProductCategory>> {
        const conditions: SQL[] = [];
        if (filters.productId) conditions.push(eq(productCategories.productId, filters.productId));
        if (filters.categoryId) conditions.push(eq(productCategories.categoryId, filters.categoryId));

        const where = conditions.length ? and(...conditions) : undefined;
        const { page, pageSize } = pagination;
        const skip = (page - 1) * pageSize;
        const [rows, totalRows] = await Promise.all([
            this.db.select().from(productCategories).where(where).limit(pageSize).offset(skip),
            this.db.select({ value: count() }).from(productCategories).where(where),
        ]);

        const totalElements = Number(totalRows[0]?.value ?? 0);
        return {
            page,
            pageSize,
            totalElements,
            totalPages: Math.max(0, Math.ceil(totalElements / pageSize)),
            content: rows,
        };
    }

    async update(
        productId: string,
        categoryId: string,
        data: Partial<Pick<ProductCategory, 'createdAt' | 'updatedAt'>>,
        executor: DatabaseExecutor = this.db,
    ): Promise<ProductCategory | undefined> {
        const [updated] = await executor
            .update(productCategories)
            .set({ ...data, updatedAt: new Date() })
            .where(
                and(
                    eq(productCategories.productId, productId),
                    eq(productCategories.categoryId, categoryId),
                ),
            )
            .returning();
        return updated;
    }

    async delete(productId: string, categoryId: string, executor: DatabaseExecutor = this.db) {
        await executor.delete(productCategories)
            .where(and(eq(productCategories.productId, productId), eq(productCategories.categoryId, categoryId)))
    }

    async deleteAll(productId: string, executor: DatabaseExecutor = this.db) {
        await executor.delete(productCategories)
            .where(eq(productCategories.productId, productId))
    }
}
