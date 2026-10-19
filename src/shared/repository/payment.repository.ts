import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import {
  orders,
  payments,
  type NewPayment,
  type Payment,
} from '@config/database/schema';
import type { dbRelations } from '@config/database/schema/relations';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { DatabaseExecutor } from './database-executor';
import { eq, and } from 'drizzle-orm';

@Injectable()
export class PaymentRepository {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>,
  ) {}

  async create(
    data: NewPayment,
    executor: DatabaseExecutor = this.db,
  ): Promise<Payment> {
    const [payment] = await executor.insert(payments).values(data).returning();
    return payment;
  }

  async updateProviderPayment(
    id: string,
    providerPaymentId: string,
    status: Payment['status'],
  ): Promise<Payment> {
    const [payment] = await this.db
      .update(payments)
      .set({ providerPaymentId, status, updatedAt: new Date() })
      .where(eq(payments.id, id))
      .returning();
    return payment;
  }

  async findByProviderPaymentId(providerPaymentId: string) {
    const [payment] = await this.db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.provider, 'MERCADO_PAGO'),
          eq(payments.providerPaymentId, providerPaymentId),
        ),
      );
    return payment;
  }

  async updateFromWebhook(
    id: string,
    orderId: string,
    status: Payment['status'],
    failureReason?: string,
  ) {
    return this.db.transaction(async (tx) => {
      const [payment] = await tx
        .update(payments)
        .set({
          status,
          failureReason: failureReason ?? null,
          paidAt: status === 'PAID' ? new Date() : undefined,
          updatedAt: new Date(),
        })
        .where(eq(payments.id, id))
        .returning();

      if (status === 'PAID') {
        await tx
          .update(orders)
          .set({
            status: 'PAID',
            paymentStatus: 'PAID',
            updatedAt: new Date(),
          })
          .where(eq(orders.id, orderId));
      }
      return payment;
    });
  }
}
