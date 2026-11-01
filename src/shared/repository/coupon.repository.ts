import { InjectDrizzle } from '@nestjs/drizzle';
import { and, count, eq, or, isNull, gte, lte, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { coupons, type NewCoupon } from '@config/database/schema';
import type { dbRelations } from '@config/database/schema/relations';
import type { DatabaseExecutor } from './database-executor';
import type {
  PaginatedResponse,
  PaginationDTO,
} from '@shared/dtos/pagination.dto';
import type { Coupon } from '@config/database/schema/order';

export class CouponRepository {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>,
  ) {}

  async create(data: NewCoupon) {
    const [coupon] = await this.db.insert(coupons).values(data).returning();
    return coupon;
  }

  async list(pagination: PaginationDTO): Promise<PaginatedResponse<Coupon>> {
    const { page, pageSize } = pagination;
    const skip = (page - 1) * pageSize;
    const [rows, totalRows] = await Promise.all([
      this.db.select().from(coupons).limit(pageSize).offset(skip),
      this.db.select({ value: count() }).from(coupons),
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

  async update(id: string, data: Partial<NewCoupon>) {
    const [coupon] = await this.db
      .update(coupons)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(coupons.id, id))
      .returning();
    return coupon;
  }

  async delete(id: string) {
    const [coupon] = await this.db
      .delete(coupons)
      .where(eq(coupons.id, id))
      .returning();
    return coupon;
  }

  async findValid(
    code: string,
    subtotal: string,
    executor: DatabaseExecutor = this.db,
  ) {
    const now = new Date();
    const [coupon] = await executor
      .select()
      .from(coupons)
      .where(
        and(
          eq(coupons.code, code.toUpperCase()),
          eq(coupons.active, true),
          lte(coupons.minimumSubtotal, subtotal),
          or(isNull(coupons.startsAt), lte(coupons.startsAt, now)),
          or(isNull(coupons.expiresAt), gte(coupons.expiresAt, now)),
          or(
            isNull(coupons.maxUses),
            sql`${coupons.usedCount} < ${coupons.maxUses}`,
          ),
        ),
      )
      .limit(1);
    return coupon;
  }

  async incrementUsage(id: string, executor: DatabaseExecutor = this.db) {
    const [coupon] = await executor
      .update(coupons)
      .set({ usedCount: sql`${coupons.usedCount} + 1`, updatedAt: new Date() })
      .where(
        and(
          eq(coupons.id, id),
          or(
            isNull(coupons.maxUses),
            sql`${coupons.usedCount} < ${coupons.maxUses}`,
          ),
        ),
      )
      .returning();
    return coupon;
  }
}
