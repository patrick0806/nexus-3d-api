import z from 'zod';

export const orderStatusSchema = z.enum([
  'PENDING_PAYMENT',
  'PAID',
  'CANCELLED',
  'COMPLETED',
]);
export const paymentStatusSchema = z.enum([
  'PENDING',
  'PROCESSING',
  'PAID',
  'FAILED',
  'REFUNDED',
  'CANCELLED',
]);
export const orderItemSchema = z.object({
  id: z.uuid(),
  orderId: z.uuid(),
  productId: z.uuid(),
  variantId: z.uuid(),
  productNameSnapshot: z.string(),
  variantNameSnapshot: z.string(),
  skuSnapshot: z.string(),
  unitPrice: z.string(),
  quantity: z.number().int().positive(),
  total: z.string(),
  createdAt: z.iso.datetime(),
});
export const paymentSchema = z.object({
  id: z.uuid(),
  orderId: z.uuid(),
  provider: z.enum(['FAKE', 'MERCADO_PAGO', 'ASAAS']),
  method: z.enum(['CARD', 'PIX', 'BOLETO']),
  installments: z.number().int().positive(),
  providerPaymentId: z.string().nullable(),
  status: paymentStatusSchema,
  amount: z.string(),
  failureReason: z.string().nullable(),
  paidAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export const orderSchema = z.object({
  id: z.uuid(),
  orderNumber: z.string(),
  userId: z.uuid(),
  status: orderStatusSchema,
  paymentStatus: paymentStatusSchema,
  subtotal: z.string(),
  shippingAmount: z.string(),
  discountAmount: z.string(),
  couponCode: z.string().nullable(),
  couponDiscountAmount: z.string(),
  totalAmount: z.string(),
  shippingMethod: z.string(),
  shippingAddressSnapshot: z.record(z.string(), z.unknown()),
  shippingQuoteSnapshot: z.record(z.string(), z.unknown()),
  trackingCode: z.string().nullable(),
  melhorEnvioOrderId: z.string().nullable(),
  melhorEnvioStatus: z.string().nullable(),
  melhorEnvioData: z.unknown().nullable(),
  idempotencyKey: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  user: z
    .object({
      name: z.string(),
      email: z.email(),
    })
    .optional(),
  items: z.array(orderItemSchema).optional(),
  payment: paymentSchema.optional(),
});
