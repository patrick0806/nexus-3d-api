import { productVariants, type NewProductVariation, type ProductVariation } from '@config/database/schema/product';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { PaginatedResponse, PaginationDTO } from '@shared/dtos/pagination.dto';
import type { ProductStatusDTO } from '@shared/dtos/product.dto';
import { and, count, eq, SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { dbRelations } from '@config/database/schema/relations';
import type { DatabaseExecutor } from './database-executor';

@Injectable()
export class ProductVariantRepository {
    constructor(
        @InjectDrizzle()
        private db: NodePgDatabase<typeof dbRelations>,
    ) { }

    async create(data: NewProductVariation, executor: DatabaseExecutor = this.db): Promise<ProductVariation> {
        const [saved] = await executor.insert(productVariants).values(data).returning();
        return saved;
    }

    async findById(id: string): Promise<ProductVariation | undefined> {
        const [variant] = await this.db.select().from(productVariants).where(eq(productVariants.id, id));
        return variant;
    }

    async findBySku(sku: string): Promise<ProductVariation | undefined> {
        const [variant] = await this.db.select().from(productVariants).where(eq(productVariants.sku, sku));
        return variant;
    }

    async list(
        pagination: PaginationDTO,
        filters: { productId?: string; status?: ProductStatusDTO } = {},
    ): Promise<PaginatedResponse<ProductVariation>> {
        const conditions: SQL[] = [];
        if (filters.productId) conditions.push(eq(productVariants.productId, filters.productId));
        if (filters.status) conditions.push(eq(productVariants.status, filters.status));

        const where = conditions.length ? and(...conditions) : undefined;
        const { page, pageSize } = pagination;
        const skip = (page - 1) * pageSize;
        const [rows, totalRows] = await Promise.all([
            this.db.select().from(productVariants).where(where).limit(pageSize).offset(skip),
            this.db.select({ value: count() }).from(productVariants).where(where),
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
        id: string,
        data: Partial<Omit<ProductVariation, 'id' | 'productId' | 'createdAt' | 'updatedAt'>>,
        executor: DatabaseExecutor = this.db,
    ): Promise<ProductVariation | undefined> {
        const [updated] = await executor
            .update(productVariants)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(productVariants.id, id))
            .returning();
        return updated;
    }

    async delete(variantId: string, executor: DatabaseExecutor = this.db) {
        await executor.delete(productVariants).where(eq(productVariants.id, variantId))
    }

    async deleteAll(productId: string, executor: DatabaseExecutor = this.db) {
        await executor.delete(productVariants).where(eq(productVariants.productId, productId));
    }
}
