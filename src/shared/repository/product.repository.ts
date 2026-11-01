import { productCategories, products, type NewProduct, type Product } from '@config/database/schema/product';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { PaginatedResponse, PaginationDTO } from '@shared/dtos/pagination.dto';
import type { ProductDTO, ProductStatusDTO } from '@shared/dtos/product.dto';
import { and, count, eq, ilike, SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { dbRelations } from '@config/database/schema/relations';
import type { DatabaseExecutor } from './database-executor';

@Injectable()
export class ProductRepository {
    constructor(
        @InjectDrizzle()
        private db: NodePgDatabase<typeof dbRelations>,
    ) { }

    async create(data: NewProduct, executor: DatabaseExecutor = this.db): Promise<Product> {
        const [saved] = await executor.insert(products).values(data).returning();
        return saved;
    }

    async findById(id: string): Promise<ProductDTO | undefined> {
        const product = await this.db.query.products.findFirst({
            where: { id: { eq: id } },
            with: {
                categories: true,
                variants: true,
                images: true,
            },
        });
        return product as unknown as ProductDTO | undefined;
    }

    async findBySlug(slug: string): Promise<ProductDTO | undefined> {
        const product = await this.db.query.products.findFirst({
            where: { slug: { eq: slug } },
            with: {
                categories: true,
                variants: true,
                images: true,
            },
        });
        return product as unknown as ProductDTO | undefined;
    }

    async findBySku(sku: string): Promise<Product | undefined> {
        const [product] = await this.db.select().from(products).where(eq(products.sku, sku));
        return product;
    }

    async list(
        pagination: PaginationDTO,
        filters: { name?: string; status?: ProductStatusDTO, categoryId?: string } = {},
        variantStatus?: ProductStatusDTO,
    ): Promise<PaginatedResponse<ProductDTO>> {
        const conditions: SQL[] = [];
        if (filters.name) conditions.push(ilike(products.name, `%${filters.name}%`));
        if (filters.status) conditions.push(eq(products.status, filters.status));

        const where = conditions.length ? and(...conditions) : undefined;
        const { page, pageSize } = pagination;
        const skip = (page - 1) * pageSize;
        const relationWhere = {
            name: filters.name ? { ilike: `%${filters.name}%` } : undefined,
            status: filters.status ? { eq: filters.status } : undefined,
            categories: filters.categoryId
                ? { id: { eq: filters.categoryId } }
                : undefined,
        };
        const totalRowsQuery = filters.categoryId
            ? this.db
                .select({ value: count() })
                .from(products)
                .innerJoin(productCategories, eq(products.id, productCategories.productId))
                .where(and(...conditions, eq(productCategories.categoryId, filters.categoryId)))
            : this.db.select({ value: count() }).from(products).where(where);
        const [rows, totalRows] = await Promise.all([
            this.db.query.products.findMany({
                where: relationWhere,
                with: {
                    categories: true,
                    variants: true,
                    images: true,
                },
                limit: pageSize,
                offset: skip,
            }),
            totalRowsQuery,
        ]);

        const totalElements = Number(totalRows[0]?.value ?? 0);
        const content = variantStatus
            ? (rows as unknown as ProductDTO[]).map((product) => ({
                ...product,
                variants: product.variants.filter((variant) => variant.status === variantStatus),
            }))
            : rows as unknown as ProductDTO[];
        return {
            page,
            pageSize,
            totalElements,
            totalPages: Math.max(0, Math.ceil(totalElements / pageSize)),
            content,
        };
    }

    async update(
        id: string,
        data: Partial<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>,
        executor: DatabaseExecutor = this.db,
    ): Promise<Product | undefined> {
        const [updated] = await executor
            .update(products)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(products.id, id))
            .returning();
        return updated;
    }

    async delete(productId: string, executor: DatabaseExecutor = this.db) {
        await executor.delete(products).where(eq(products.id, productId))
    }
}
