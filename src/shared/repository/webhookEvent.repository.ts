import { Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { InjectDrizzle } from '@nestjs/drizzle';
import { webhookEvents } from '@config/database/schema';
import type { dbRelations } from '@config/database/schema/relations';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

@Injectable()
export class WebhookEventRepository {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof dbRelations>,
  ) {}

  async claim(
    provider: string,
    eventId: string,
    paymentId: string,
    type?: string,
  ) {
    const [created] = await this.db
      .insert(webhookEvents)
      .values({
        provider,
        eventId,
        paymentId,
        type: type ?? null,
        status: 'PROCESSING',
      })
      .onConflictDoNothing({
        target: [webhookEvents.provider, webhookEvents.eventId],
      })
      .returning();

    if (created) return { claimed: true, event: created };

    const [existing] = await this.db
      .select()
      .from(webhookEvents)
      .where(
        and(
          eq(webhookEvents.provider, provider),
          eq(webhookEvents.eventId, eventId),
        ),
      );

    if (existing?.status === 'FAILED') {
      const [retried] = await this.db
        .update(webhookEvents)
        .set({
          status: 'PROCESSING',
          error: null,
          receivedAt: new Date(),
          processedAt: null,
        })
        .where(
          and(
            eq(webhookEvents.provider, provider),
            eq(webhookEvents.eventId, eventId),
          ),
        )
        .returning();
      return { claimed: Boolean(retried), event: retried ?? existing };
    }

    return { claimed: false, event: existing };
  }

  markProcessed(id: string) {
    return this.db
      .update(webhookEvents)
      .set({ status: 'PROCESSED', processedAt: new Date() })
      .where(eq(webhookEvents.id, id));
  }

  markFailed(id: string, error: string) {
    return this.db
      .update(webhookEvents)
      .set({ status: 'FAILED', error: error.slice(0, 2000) })
      .where(eq(webhookEvents.id, id));
  }
}
