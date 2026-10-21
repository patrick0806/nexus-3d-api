import z from 'zod';

const couponFields = z.object({
  code: z
    .string()
    .trim()
    .min(1)
    .max(50)
    .transform((value) => value.toUpperCase()),
  discountType: z.enum(['PERCENTAGE', 'FIXED']),
  discountValue: z.number().positive(),
  minimumSubtotal: z.number().nonnegative().default(0),
  maxUses: z.number().int().positive().nullable().optional(),
  startsAt: z.iso.datetime().nullable().optional(),
  expiresAt: z.iso.datetime().nullable().optional(),
  active: z.boolean().default(true),
});

const validateDiscount = (
  value: { discountType?: 'PERCENTAGE' | 'FIXED'; discountValue?: number },
  context: z.RefinementCtx,
) => {
  if (value.discountType === 'PERCENTAGE' && value.discountValue > 100)
    context.addIssue({
      code: 'custom',
      path: ['discountValue'],
      message: 'Percentage discount cannot exceed 100',
    });
};

export const couponSchema = couponFields.superRefine(validateDiscount);

export const updateCouponSchema = couponFields
  .partial()
  .superRefine(validateDiscount);
export type CreateCouponDTO = z.infer<typeof couponSchema>;
export type UpdateCouponDTO = z.infer<typeof updateCouponSchema>;
