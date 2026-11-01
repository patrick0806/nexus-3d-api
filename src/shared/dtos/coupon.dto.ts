import z from 'zod';

const couponTimestamp = z.iso.date() as unknown as z.ZodType<Date>;

export const couponSchema = z
  .object({
    id: z.uuid(),
    code: z.string().min(1).max(50),
    discountType: z.enum(['PERCENTAGE', 'FIXED']),
    discountValue: z.string(),
    minimumSubtotal: z.string(),
    maxUses: z.number().int().positive().nullable(),
    usedCount: z.number().int().nonnegative(),
    startsAt: couponTimestamp.nullable(),
    expiresAt: couponTimestamp.nullable(),
    active: z.boolean(),
    createdAt: couponTimestamp,
    updatedAt: couponTimestamp,
  })
  .describe('Coupon details.');
