import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { orders, orderItems, type NewOrder, type NewOrderItem, type Order } from '@config/database/schema';
import type { dbRelations } from '@config/database/schema/relations';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { DatabaseExecutor } from './database-executor';
import { eq } from 'drizzle-orm';

@Injectable()
export class OrderRepository {
    constructor(@InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>) {}

    async create(data: NewOrder, executor: DatabaseExecutor = this.db): Promise<Order> {
        const [order] = await executor.insert(orders).values(data).returning();
        return order;
    }

    async createItem(data: NewOrderItem, executor: DatabaseExecutor = this.db) {
        const [item] = await executor.insert(orderItems).values(data).returning();
        return item;
    }

    async findById(id: string) {
        const [order] = await this.db.select().from(orders).where(eq(orders.id, id));
        return order;
    }
}
