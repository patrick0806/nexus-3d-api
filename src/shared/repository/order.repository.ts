import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  orders,
  orderItems,
  payments,
  users,
  type NewOrder,
  type NewOrderItem,
  type Order,
} from '@config/database/schema';
import type { dbRelations } from '@config/database/schema/relations';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { DatabaseExecutor } from './database-executor';
import { and, count, eq, ilike, isNull, like, ne, or, SQL } from 'drizzle-orm';
import type {
  PaginatedResponse,
  PaginationDTO,
} from '@shared/dtos/pagination.dto';

@Injectable()
export class OrderRepository {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>,
  ) {}

  async create(
    data: NewOrder,
    executor: DatabaseExecutor = this.db,
  ): Promise<Order> {
    const [order] = await executor.insert(orders).values(data).returning();
    return order;
  }

  async createItem(data: NewOrderItem, executor: DatabaseExecutor = this.db) {
    const [item] = await executor.insert(orderItems).values(data).returning();
    return item;
  }

  async findById(id: string) {
    const [row] = await this.db
      .select({
        order: orders,
        user: {
          name: users.name,
          email: users.email,
          cpf: users.cpf,
          phoneNumber: users.phoneNumber,
        },
      })
      .from(orders)
      .innerJoin(users, eq(orders.userId, users.id))
      .where(eq(orders.id, id));
    if (!row) return undefined;
    return this.withOrderRelations(row.order, row.user);
  }

  async findByOrderNumber(orderNumber: string) {
    const [row] = await this.db
      .select({
        order: orders,
        user: {
          name: users.name,
          email: users.email,
          cpf: users.cpf,
          phoneNumber: users.phoneNumber,
        },
      })
      .from(orders)
      .innerJoin(users, eq(orders.userId, users.id))
      .where(eq(orders.orderNumber, orderNumber));
    if (!row) return undefined;
    return this.withOrderRelations(row.order, row.user);
  }

  async list(
    pagination: PaginationDTO,
    filters: {
      userId?: string;
      status?: Order['status'];
      orderNumber?: string;
      name?: string;
      email?: string;
    },
  ): Promise<
    PaginatedResponse<Order & { user: { name: string; email: string } }>
  > {
    const where = this.buildListFilter(filters);
    const skip = (pagination.page - 1) * pagination.pageSize;
    const [rows, totalRows] = await Promise.all([
      this.db
        .select({
          order: orders,
          user: {
            name: users.name,
            email: users.email,
          },
        })
        .from(orders)
        .innerJoin(users, eq(orders.userId, users.id))
        .where(where)
        .limit(pagination.pageSize)
        .offset(skip),
      this.db
        .select({ value: count() })
        .from(orders)
        .innerJoin(users, eq(orders.userId, users.id))
        .where(where),
    ]);
    const totalElements = Number(totalRows[0]?.value ?? 0);
    return {
      page: pagination.page,
      pageSize: pagination.pageSize,
      totalElements,
      totalPages: Math.max(0, Math.ceil(totalElements / pagination.pageSize)),
      content: rows.map(({ order, user }) => ({ ...order, user })),
    };
  }

  async updateStatus(
    id: string,
    status: Order['status'],
  ): Promise<Order | undefined> {
    const [order] = await this.db
      .update(orders)
      .set({
        status,
        ...(status === 'PAID' ? { paymentStatus: 'PAID' as const } : {}),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();
    return order;
  }

  async cancel(id: string): Promise<Order | undefined> {
    return this.db.transaction(async (tx) => {
      const [order] = await tx
        .update(orders)
        .set({ status: 'CANCELLED', updatedAt: new Date() })
        .where(eq(orders.id, id))
        .returning();
      if (order)
        await tx
          .update(payments)
          .set({ status: 'CANCELLED', updatedAt: new Date() })
          .where(eq(payments.orderId, id));
      return order;
    });
  }

  async updateTrackingCode(
    id: string,
    trackingCode: string,
  ): Promise<Order | undefined> {
    const [order] = await this.db
      .update(orders)
      .set({ trackingCode, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return order;
  }

  async updateShippingAddress(
    id: string,
    shippingAddressSnapshot: Order['shippingAddressSnapshot'],
  ): Promise<Order | undefined> {
    const [order] = await this.db
      .update(orders)
      .set({ shippingAddressSnapshot, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return order;
  }

  async updateMelhorEnvioData(
    id: string,
    data: {
      orderId: string;
      status?: string;
      response: unknown;
      trackingCode?: string | null;
    },
  ) {
    const [order] = await this.db
      .update(orders)
      .set({
        melhorEnvioOrderId: data.orderId,
        melhorEnvioStatus: data.status,
        melhorEnvioData: data.response,
        ...(data.trackingCode !== undefined
          ? { trackingCode: data.trackingCode }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();
    return order;
  }

  async claimMelhorEnvioCart(id: string) {
    const [order] = await this.db
      .update(orders)
      .set({ melhorEnvioStatus: 'CREATING', updatedAt: new Date() })
      .where(
        and(
          eq(orders.id, id),
          isNull(orders.melhorEnvioOrderId),
          or(
            isNull(orders.melhorEnvioStatus),
            ne(orders.melhorEnvioStatus, 'CREATING'),
          ),
        ),
      )
      .returning();
    return order;
  }

  async markMelhorEnvioError(id: string) {
    await this.db
      .update(orders)
      .set({ melhorEnvioStatus: 'ERROR', updatedAt: new Date() })
      .where(eq(orders.id, id));
  }

  private async withOrderRelations(
    order: Order,
    user: {
      name: string;
      email: string;
      cpf?: string | null;
      phoneNumber?: string | null;
    },
  ) {
    const [items, payment] = await Promise.all([
      this.db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
      this.db.select().from(payments).where(eq(payments.orderId, order.id)),
    ]);
    return { ...order, user, items, payment: payment[0] };
  }

  private buildListFilter(filters: {
    userId?: string;
    status?: Order['status'];
    orderNumber?: string;
    name?: string;
    email?: string;
  }): SQL | undefined {
    const conditions: SQL[] = [];
    if (filters.userId) conditions.push(eq(orders.userId, filters.userId));
    if (filters.status) conditions.push(eq(orders.status, filters.status));
    if (filters.orderNumber)
      conditions.push(like(orders.orderNumber, `%${filters.orderNumber}%`));
    if (filters.name) conditions.push(ilike(users.name, `%${filters.name}%`));
    if (filters.email) conditions.push(like(users.email, `%${filters.email}%`));
    return conditions.length ? and(...conditions) : undefined;
  }
}
