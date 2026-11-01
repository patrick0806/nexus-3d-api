import {
  themes,
  type NewTheme,
  type Theme,
} from '@config/database/schema/theme';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { and, count, eq, ilike, SQL } from 'drizzle-orm';
import type {
  PaginatedResponse,
  PaginationDTO,
} from '@shared/dtos/pagination.dto';

@Injectable()
export class ThemeRepository {
  constructor(@InjectDrizzle() private db: NodePgDatabase) {}

  async findById(id: string): Promise<Theme | undefined> {
    const [theme] = await this.db
      .select()
      .from(themes)
      .where(eq(themes.id, id));
    return theme;
  }

  async findBySlug(slug: string): Promise<Theme | undefined> {
    const [theme] = await this.db
      .select()
      .from(themes)
      .where(eq(themes.slug, slug));
    return theme;
  }

  async list(
    pagination: PaginationDTO,
    filters: { isActive?: boolean; name?: string },
  ): Promise<PaginatedResponse<Theme>> {
    const conditions: SQL[] = [];
    if (filters.isActive !== undefined)
      conditions.push(eq(themes.isActive, filters.isActive));
    if (filters.name) conditions.push(ilike(themes.name, `%${filters.name}%`));
    const where = conditions.length ? and(...conditions) : undefined;
    const skip = (pagination.page - 1) * pagination.pageSize;
    const [rows, totalRows] = await Promise.all([
      this.db
        .select()
        .from(themes)
        .where(where)
        .limit(pagination.pageSize)
        .offset(skip),
      this.db.select({ value: count() }).from(themes).where(where),
    ]);
    const totalElements = Number(totalRows[0]?.value ?? 0);
    return {
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalElements,
      totalPages: Math.max(0, Math.ceil(totalElements / pagination.pageSize)),
      content: rows,
    };
  }

  async create(data: NewTheme): Promise<Theme> {
    const [theme] = await this.db.insert(themes).values(data).returning();
    return theme;
  }

  async update(id: string, data: Partial<Theme>): Promise<Theme | undefined> {
    const [theme] = await this.db
      .update(themes)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(themes.id, id))
      .returning();
    return theme;
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(themes).where(eq(themes.id, id));
  }
}
