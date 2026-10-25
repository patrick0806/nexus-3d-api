import z from 'zod';

export const quoteShippingSchema = z.object({
  zipCode: z.string().regex(/^\d{5}-?\d{3}$/),
  state: z
    .string()
    .length(2)
    .transform((value) => value.toUpperCase()),
  originPostalCode: z.string().regex(/^\d{5}-?\d{3}$/).optional(),
  items: z.array(z.object({
    variantId: z.uuid(),
    quantity: z.number().int().positive(),
  })).min(1),
  options: z.object({ receipt: z.boolean().optional(), own_hand: z.boolean().optional() }).optional(),
  services: z.string().optional(),
});

export type QuoteShippingDTO = z.infer<typeof quoteShippingSchema>;
