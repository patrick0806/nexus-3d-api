import { z } from 'zod';

export const PAYMENT_STATUS_UPDATED_EVENT = 'payment.status.updated';

export const PaymentStatusUpdatedEventSchema = z.object({
  orderId: z.string(),
  orderNumber: z.string(),
  totalAmount: z.string(),
  previousStatus: z.enum([
    'PENDING',
    'PROCESSING',
    'PAID',
    'FAILED',
    'CANCELLED',
    'REFUNDED',
  ]),
  status: z.enum(['PAID', 'CANCELLED']),
});

export type PaymentStatusUpdatedEvent = z.infer<
  typeof PaymentStatusUpdatedEventSchema
>;
