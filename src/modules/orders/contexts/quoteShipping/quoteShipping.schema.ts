import z from 'zod';

export const quoteShippingSchema = z.object({
  zipCode: z.string().regex(/^\d{5}-?\d{3}$/),
  state: z
    .string()
    .length(2)
    .transform((value) => value.toUpperCase()),
});

export type QuoteShippingDTO = z.infer<typeof quoteShippingSchema>;
