import { sql } from 'drizzle-orm';
import {
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export const webhookEvents = pgTable(
  'webhook_events',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    provider: text('provider').notNull(),
    eventId: text('event_id').notNull(),
    paymentId: text('payment_id').notNull(),
    type: text('type'),
    status: text('status').notNull().default('PROCESSING'),
    error: text('error'),
    receivedAt: timestamp('received_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    processedAt: timestamp('processed_at', { withTimezone: true }),
  },
  (table) => [
    unique('webhook_events_provider_event_id_unique').on(
      table.provider,
      table.eventId,
    ),
    index('webhook_events_status_idx').on(table.status),
    index('webhook_events_payment_id_idx').on(table.paymentId),
  ],
);

export type WebhookEvent = typeof webhookEvents.$inferSelect;
