import z from 'zod';

export const periodSchema = z.object({
  days: z.coerce.number().int().min(1).max(365).default(30),
});
export type PeriodDTO = z.infer<typeof periodSchema>;
const revenuePeriodSchema = z.object({
  days: z.number(),
  totalRevenue: z.string(),
  orders: z.number(),
});
export const revenueSchema = z.object({
  last7Days: revenuePeriodSchema,
  last30Days: revenuePeriodSchema,
});
export const ordersMetricSchema = z.object({
  days: z.number(),
  orders: z.number(),
});
export const averageTicketSchema = z.object({
  days: z.number(),
  averageTicket: z.string(),
});
export const newCustomersSchema = z.object({
  days: z.number(),
  newCustomers: z.number(),
});
export const conversionRateSchema = z.object({
  days: z.number(),
  attempts: z.number(),
  converted: z.number(),
  rate: z.number(),
});
export const pendingPaymentsSchema = z.object({
  days: z.number(),
  pendingPayments: z.number(),
});
export const failedPaymentRateSchema = z.object({
  days: z.number(),
  failed: z.number(),
  attempts: z.number(),
  rate: z.number(),
});
export const couponsUsedSchema = z.object({
  days: z.number(),
  couponsUsed: z.number(),
});
export const bestSellingProductSchema = z.object({
  days: z.number(),
  product: z
    .object({
      productId: z.uuid(),
      productName: z.string(),
      quantity: z.number(),
      revenue: z.string(),
    })
    .nullable(),
});
export const topCategoryRevenueSchema = z.object({
  days: z.number(),
  category: z
    .object({
      categoryId: z.uuid(),
      categoryName: z.string().nullable(),
      revenue: z.string(),
    })
    .nullable(),
});
