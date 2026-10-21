import z from 'zod';

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1).max(50),
  subtotal: z.number().nonnegative(),
});

export type ValidateCouponDTO = z.infer<typeof validateCouponSchema>;
