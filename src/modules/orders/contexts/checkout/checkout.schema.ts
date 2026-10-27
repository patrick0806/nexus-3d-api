import z from 'zod';

export const shippingAddressSchema = z.object({
  recipientName: z.string().min(1).max(255),
  zipCode: z.string().regex(/^\d{5}-?\d{3}$/),
  street: z.string().min(1).max(255),
  number: z.string().min(1).max(30),
  complement: z.string().max(255).optional(),
  neighborhood: z.string().min(1).max(255),
  city: z.string().min(1).max(100),
  state: z
    .string()
    .length(2)
    .transform((value) => value.toUpperCase()),
});

export type ShippingAddressDTO = z.infer<typeof shippingAddressSchema> & {
  state: string;
};

const cardPaymentSchema = z.object({
  method: z.literal('CARD'),
  token: z.string().min(1),
  paymentMethodId: z.string().min(1),
  issuerId: z.number().int().positive().optional(),
  installments: z.number().int().min(1).max(21).default(1),
  payerEmail: z.email(),
  payerDocument: z.string().min(5).max(30),
});

const pixPaymentSchema = z.object({
  method: z.literal('PIX'),
  installments: z.literal(1).default(1),
  payerEmail: z.email(),
  payerDocument: z.string().min(5).max(30),
});

const boletoPaymentSchema = z.object({
  method: z.literal('BOLETO'),
  installments: z.literal(1).default(1),
  payerEmail: z.email(),
  payerDocument: z.string().min(5).max(30),
});

export const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        variantId: z.uuid(),
        quantity: z.number().int().min(1).max(99),
      }),
    )
    .min(1)
    .max(100)
    .refine(
      (items) =>
        new Set(items.map((item) => item.variantId)).size === items.length,
      'Each variant can only appear once',
    ),
  shippingAddress: shippingAddressSchema,
  shippingMethod: z.string().min(1).max(80),
  couponCode: z.string().trim().min(1).max(50).optional(),
  payment: z.discriminatedUnion('method', [
    cardPaymentSchema,
    pixPaymentSchema,
    boletoPaymentSchema,
  ]),
});

export type CheckoutDTO = z.infer<typeof checkoutSchema>;
