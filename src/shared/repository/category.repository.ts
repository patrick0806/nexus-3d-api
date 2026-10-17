import { categories, type Category, type NewCategory } from "@config/database/schema/categoiry";
import { productCategories } from "@config/database/schema/product";
import { Injectable } from "@nestjs/common";
import { InjectDrizzle } from "@nestjs/drizzle";
import type { PaginatedResponse, PaginationDTO } from "@shared/dtos/pagination.dto";
import { and, count, eq, like, SQL } from "drizzle-orm";
import type { NodePgDatabase } from "drizzle-orm/node-postgres";

@Injectable()
export class CategoryRepository {
    constructor(
        @InjectDrizzle()
        private db: NodePgDatabase
    ) { }

    async findById(id: string): Promise<Category | undefined> {
        const [category] = await this.db.select().from(categories).where(eq(categories.id, id));
        return category;
    }

    async findBySlug(slug: string): Promise<Category | undefined> {
        const [category] = await this.db.select().from(categories).where(eq(categories.slug, slug));
        return category;
    }

    async countProducts(categoryId: string): Promise<number> {
        const [result] = await this.db
            .select({ value: count() })
            .from(productCategories)
            .where(eq(productCategories.categoryId, categoryId));
        return Number(result?.value ?? 0);
    }

    async list(pagination: PaginationDTO, filters: { isActive: boolean, name: string }): Promise<PaginatedResponse<Category>> {
        const conditions: SQL[] = []
        if (filters.isActive != null) {
            conditions.push(eq(categories.isActive, filters.isActive))
        }

        if (filters.name) {
            conditions.push(like(categories.name, `%${filters.name}%`))
        }

        const where = conditions.length ? and(...conditions) : undefined;
        const { page, pageSize } = pagination;
        const skip = (page - 1) * pageSize;
        const [rows, totalRows] = await Promise.all([
            this.db.select().from(categories).where(where).limit(pageSize).offset(skip),
            this.db.select({ value: count() }).from(categories).where(where)
        ])

        const totalElements = Number(totalRows[0]?.value ?? 0)
        const totalPages = Math.max(0, Math.ceil(totalElements / pageSize))
        return {
            page,
            pageSize,
            totalElements,
            totalPages,
            content: rows
        };
    }

    async create(category: NewCategory): Promise<Category> {
        const [saved] = await this.db.insert(categories).values(category).returning();
        return saved
    }

    async update(id: string, data: Partial<Category>): Promise<Category> {
        const [row] = await this.db
            .update(categories)
            .set({ ...data, updatedAt: new Date() })
            .where(eq(categories.id, id))
            .returning();

        return row;
    }

    async delete(id: string): Promise<void> {
        await this.db.delete(categories).where(eq(categories.id, id))
    }
}
