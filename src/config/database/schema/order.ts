import { sql } from 'drizzle-orm';
import {
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  timestamp,
  uuid,
  varchar,
  integer,
  text,
  index,
  unique,
  boolean,
} from 'drizzle-orm/pg-core';
import { users } from './user';
import { discountType } from './product';

export const coupons = pgTable('coupons', {
  id: uuid('id')
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  code: varchar('code', { length: 50 }).notNull().unique(),
  discountType: discountType('discount_type').notNull(),
  discountValue: numeric('discount_value', {
    precision: 10,
    scale: 2,
  }).notNull(),
  minimumSubtotal: numeric('minimum_subtotal', { precision: 12, scale: 2 })
    .notNull()
    .default('0.00'),
  maxUses: integer('max_uses'),
  usedCount: integer('used_count').notNull().default(0),
  startsAt: timestamp('starts_at', { withTimezone: true }),
  expiresAt: timestamp('expires_at', { withTimezone: true }),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const orderStatus = pgEnum('order_status', [
  'PENDING_PAYMENT',
  'PAID',
  'CANCELLED',
  'COMPLETED',
]);

export const paymentStatus = pgEnum('payment_status', [
  'PENDING',
  'PROCESSING',
  'PAID',
  'FAILED',
  'REFUNDED',
  'CANCELLED',
]);

export const paymentProvider = pgEnum('payment_provider', [
  'FAKE',
  'MERCADO_PAGO',
  'ASAAS',
]);
export const paymentMethod = pgEnum('payment_method', [
  'CARD',
  'PIX',
  'BOLETO',
]);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    orderNumber: varchar('order_number', { length: 30 }).notNull().unique(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    status: orderStatus('status').notNull().default('PENDING_PAYMENT'),
    paymentStatus: paymentStatus('payment_status').notNull().default('PENDING'),
    subtotal: numeric('subtotal', { precision: 12, scale: 2 }).notNull(),
    shippingAmount: numeric('shipping_amount', {
      precision: 12,
      scale: 2,
    }).notNull(),
    discountAmount: numeric('discount_amount', { precision: 12, scale: 2 })
      .notNull()
      .default('0.00'),
    couponCode: varchar('coupon_code', { length: 50 }),
    couponDiscountAmount: numeric('coupon_discount_amount', {
      precision: 12,
      scale: 2,
    })
      .notNull()
      .default('0.00'),
    totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
    shippingMethod: varchar('shipping_method', { length: 80 }).notNull(),
    shippingAddressSnapshot: jsonb('shipping_address_snapshot')
      .$type<ShippingAddressSnapshot>()
      .notNull(),
    shippingQuoteSnapshot: jsonb('shipping_quote_snapshot')
      .$type<ShippingQuoteSnapshot>()
      .notNull(),
    melhorEnvioOrderId: varchar('melhor_envio_order_id', { length: 100 }),
    melhorEnvioStatus: varchar('melhor_envio_status', { length: 40 }),
    melhorEnvioData: jsonb('melhor_envio_data'),
    trackingCode: varchar('tracking_code', { length: 100 }),
    idempotencyKey: varchar('idempotency_key', { length: 255 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('orders_user_id_idx').on(table.userId),
    index('orders_status_idx').on(table.status),
    unique('orders_user_id_idempotency_key_unique').on(
      table.userId,
      table.idempotencyKey,
    ),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    productId: uuid('product_id').notNull(),
    variantId: uuid('variant_id').notNull(),
    productNameSnapshot: varchar('product_name_snapshot', {
      length: 100,
    }).notNull(),
    variantNameSnapshot: varchar('variant_name_snapshot', {
      length: 100,
    }).notNull(),
    skuSnapshot: varchar('sku_snapshot').notNull(),
    unitPrice: numeric('unit_price', { precision: 12, scale: 2 }).notNull(),
    quantity: integer('quantity').notNull(),
    total: numeric('total', { precision: 12, scale: 2 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('order_items_order_id_idx').on(table.orderId)],
);

export const payments = pgTable(
  'payments',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    provider: paymentProvider('provider').notNull(),
    method: paymentMethod('method').notNull(),
    installments: integer('installments').notNull().default(1),
    providerPaymentId: varchar('provider_payment_id', { length: 255 }),
    status: paymentStatus('status').notNull().default('PENDING'),
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    failureReason: text('failure_reason'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('payments_order_id_idx').on(table.orderId)],
);

export interface ShippingAddressSnapshot {
  recipientName: string;
  zipCode: string;
  street: string;
  number: string;
  complement?: string;
  neighborhood: string;
  city: string;
  state: string;
}

export interface ShippingQuoteSnapshot {
  method: string;
  amount: string;
  estimatedDays: number;
  destinationZipCode: string;
  providerServiceId?: number;
  packages?: MelhorEnvioPackage[];
}

export interface MelhorEnvioPackage {
  dimensions?: { height: number; width: number; length: number };
  height?: number;
  width?: number;
  length?: number;
  weight: number | string;
  insurance_value?: number | string;
  products?: Array<{ id: string; quantity: number }>;
}

export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type NewOrderItem = typeof orderItems.$inferInsert;
export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
export type Coupon = typeof coupons.$inferSelect;
export type NewCoupon = typeof coupons.$inferInsert;
