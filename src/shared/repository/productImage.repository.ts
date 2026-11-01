import {
  productImages,
  type NewProductImage,
  type ProductImage,
} from '@config/database/schema/product';
import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import type {
  PaginatedResponse,
  PaginationDTO,
} from '@shared/dtos/pagination.dto';
import { and, count, eq, SQL } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { dbRelations } from '@config/database/schema/relations';
import type { DatabaseExecutor } from './database-executor';

@Injectable()
export class ProductImageRepository {
  constructor(
    @InjectDrizzle()
    private db: NodePgDatabase<typeof dbRelations>,
  ) {}

  async create(
    data: NewProductImage,
    executor: DatabaseExecutor = this.db,
  ): Promise<ProductImage> {
    const [saved] = await executor
      .insert(productImages)
      .values(data)
      .returning();
    return saved;
  }

  async findByKey(key: string): Promise<ProductImage | undefined> {
    const [image] = await this.db
      .select()
      .from(productImages)
      .where(eq(productImages.key, key));
    return image;
  }

  async findById(id: string): Promise<ProductImage | undefined> {
    const [image] = await this.db
      .select()
      .from(productImages)
      .where(eq(productImages.id, id));
    return image;
  }

  async findAllByProductId(productId: string): Promise<ProductImage[]> {
    return this.db
      .select()
      .from(productImages)
      .where(eq(productImages.productId, productId));
  }

  async findAllByVariantId(variantId: string): Promise<ProductImage[]> {
    return this.db
      .select()
      .from(productImages)
      .where(eq(productImages.variantId, variantId));
  }

  async list(
    pagination: PaginationDTO,
    filters: { productId?: string; variantId?: string } = {},
  ): Promise<PaginatedResponse<ProductImage>> {
    const conditions: SQL[] = [];
    if (filters.productId)
      conditions.push(eq(productImages.productId, filters.productId));
    if (filters.variantId)
      conditions.push(eq(productImages.variantId, filters.variantId));

    const where = conditions.length ? and(...conditions) : undefined;
    const { page, pageSize } = pagination;
    const skip = (page - 1) * pageSize;
    const [rows, totalRows] = await Promise.all([
      this.db
        .select()
        .from(productImages)
        .where(where)
        .limit(pageSize)
        .offset(skip),
      this.db.select({ value: count() }).from(productImages).where(where),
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
    data: Partial<
      Omit<ProductImage, 'id' | 'productId' | 'createdAt' | 'updatedAt'>
    >,
    executor: DatabaseExecutor = this.db,
  ): Promise<ProductImage | undefined> {
    const [updated] = await executor
      .update(productImages)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(productImages.id, id))
      .returning();
    return updated;
  }

  async updatePositions(
    positions: Array<{ id: string; position: number }>,
    executor: DatabaseExecutor = this.db,
  ): Promise<ProductImage[]> {
    const updatedImages: ProductImage[] = [];

    for (const image of positions) {
      const updated = await this.update(
        image.id,
        { position: image.position },
        executor,
      );
      if (updated) updatedImages.push(updated);
    }

    return updatedImages;
  }

  async delete(
    productId: string,
    imageId: string,
    executor: DatabaseExecutor = this.db,
  ) {
    await executor
      .delete(productImages)
      .where(
        and(
          eq(productImages.productId, productId),
          eq(productImages.id, imageId),
        ),
      );
  }

  async deleteVariationImage(
    variantId: string,
    imageId: string,
    executor: DatabaseExecutor = this.db,
  ) {
    await executor
      .delete(productImages)
      .where(
        and(
          eq(productImages.variantId, variantId),
          eq(productImages.id, imageId),
        ),
      );
  }

  async deleteAll(productId: string, executor: DatabaseExecutor = this.db) {
    await executor
      .delete(productImages)
      .where(eq(productImages.productId, productId));
  }
  async deleteAllVariant(
    variantId: string,
    executor: DatabaseExecutor = this.db,
  ) {
    await executor
      .delete(productImages)
      .where(eq(productImages.variantId, variantId));
  }
}
