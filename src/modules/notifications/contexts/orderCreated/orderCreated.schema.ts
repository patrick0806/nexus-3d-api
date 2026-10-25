import { z } from 'zod';

export const ORDER_CREATED_EVENT = 'order.created';

export const OrderCreatedEventSchema = z.object({
  orderId: z.string(),
  orderNumber: z.string(),
  totalAmount: z.string(),
  paymentMethod: z.enum(['CARD', 'PIX', 'BOLETO']),
  customerEmail: z.email(),
});

export type OrderCreatedEvent = z.infer<typeof OrderCreatedEventSchema>;
