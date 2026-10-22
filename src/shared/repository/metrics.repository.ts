import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { dbRelations } from '@config/database/schema/relations';

type Row = Record<string, unknown>;

@Injectable()
export class MetricsRepository {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>,
  ) {}

  private async one(query: ReturnType<typeof sql>): Promise<Row> {
    const result = await this.db.execute(query);
    return (result.rows[0] as Row | undefined) ?? {};
  }

  async revenue(days: number) {
    const row = await this.one(sql`
      SELECT COALESCE(SUM(total_amount), 0)::text AS "totalRevenue",
             COUNT(*)::int AS "orders"
      FROM orders
      WHERE status IN ('PAID', 'COMPLETED')
        AND created_at >= NOW() - make_interval(days => ${days})
    `);
    return {
      days,
      totalRevenue: String(row.totalRevenue ?? '0'),
      orders: Number(row.orders ?? 0),
    };
  }

  async orders(days: number) {
    const row = await this.one(sql`
      SELECT COUNT(*)::int AS "orders"
      FROM orders
      WHERE status <> 'CANCELLED'
        AND created_at >= NOW() - make_interval(days => ${days})
    `);
    return { days, orders: Number(row.orders ?? 0) };
  }

  async averageTicket(days: number) {
    const row = await this.one(sql`
      SELECT COALESCE(AVG(total_amount), 0)::text AS "averageTicket"
      FROM orders
      WHERE status IN ('PAID', 'COMPLETED')
        AND created_at >= NOW() - make_interval(days => ${days})
    `);
    return { days, averageTicket: String(row.averageTicket ?? '0') };
  }

  async newCustomers(days: number) {
    const row = await this.one(sql`
      SELECT COUNT(*)::int AS "newCustomers"
      FROM users
      WHERE role = 'USER'
        AND created_at >= NOW() - make_interval(days => ${days})
    `);
    return { days, newCustomers: Number(row.newCustomers ?? 0) };
  }

  async conversionRate(days: number) {
    const row = await this.one(sql`
      SELECT COUNT(*)::int AS "attempts",
             COUNT(*) FILTER (WHERE status IN ('PAID', 'COMPLETED'))::int AS "converted"
      FROM orders
      WHERE created_at >= NOW() - make_interval(days => ${days})
    `);
    const attempts = Number(row.attempts ?? 0);
    const converted = Number(row.converted ?? 0);
    return {
      days,
      attempts,
      converted,
      rate: attempts ? Number(((converted / attempts) * 100).toFixed(2)) : 0,
    };
  }

  async pendingPayments(days: number) {
    const row = await this.one(sql`
      SELECT COUNT(*)::int AS "pendingPayments"
      FROM orders
      WHERE payment_status IN ('PENDING', 'PROCESSING')
        AND created_at >= NOW() - make_interval(days => ${days})
    `);
    return { days, pendingPayments: Number(row.pendingPayments ?? 0) };
  }

  async failedPaymentRate(days: number) {
    const row = await this.one(sql`
      SELECT COUNT(*) FILTER (WHERE status = 'FAILED')::int AS "failed",
             COUNT(*) FILTER (WHERE status IN ('FAILED', 'PAID', 'REFUNDED', 'CANCELLED'))::int AS "attempts"
      FROM payments
      WHERE created_at >= NOW() - make_interval(days => ${days})
    `);
    const failed = Number(row.failed ?? 0);
    const attempts = Number(row.attempts ?? 0);
    return {
      days,
      failed,
      attempts,
      rate: attempts ? Number(((failed / attempts) * 100).toFixed(2)) : 0,
    };
  }

  async couponsUsed(days: number) {
    const row = await this.one(sql`
      SELECT COUNT(*)::int AS "couponsUsed"
      FROM orders
      WHERE coupon_code IS NOT NULL
        AND status IN ('PAID', 'COMPLETED')
        AND created_at >= NOW() - make_interval(days => ${days})
    `);
    return { days, couponsUsed: Number(row.couponsUsed ?? 0) };
  }

  async bestSellingProduct(days: number) {
    const row = await this.one(sql`
      SELECT product_id AS "productId", product_name_snapshot AS "productName",
             SUM(quantity)::int AS quantity, SUM(total)::text AS revenue
      FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE o.status IN ('PAID', 'COMPLETED')
        AND o.created_at >= NOW() - make_interval(days => ${days})
      GROUP BY product_id, product_name_snapshot
      ORDER BY quantity DESC, revenue DESC LIMIT 1
    `);
    return {
      days,
      product: row.productId
        ? {
            productId: String(row.productId),
            productName: String(row.productName),
            quantity: Number(row.quantity),
            revenue: String(row.revenue),
          }
        : null,
    };
  }

  async topCategoryRevenue(days: number) {
    const row = await this.one(sql`
      SELECT c.id AS "categoryId", c.name AS "categoryName", SUM(oi.total)::text AS revenue
      FROM order_items oi
      JOIN orders o ON o.id = oi.order_id
      JOIN product_categories pc ON pc.product_id = oi.product_id
      JOIN categories c ON c.id = pc.category_id
      WHERE o.status IN ('PAID', 'COMPLETED')
        AND o.created_at >= NOW() - make_interval(days => ${days})
      GROUP BY c.id, c.name ORDER BY SUM(oi.total) DESC LIMIT 1
    `);
    return {
      days,
      category: row.categoryId
        ? {
            categoryId: String(row.categoryId),
            categoryName: String(row.categoryName),
            revenue: String(row.revenue),
          }
        : null,
    };
  }
}
