import z from 'zod';

export const shippingAddressSchema = z.object({
    recipientName: z.string().min(1).max(255),
    zipCode: z.string().regex(/^\d{5}-?\d{3}$/),
    street: z.string().min(1).max(255),
    number: z.string().min(1).max(30),
    complement: z.string().max(255).optional(),
    neighborhood: z.string().min(1).max(255),
    city: z.string().min(1).max(100),
    state: z.string().length(2).transform((value) => value.toUpperCase()),
});

export const checkoutSchema = z.object({
    items: z.array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(99) }))
        .min(1).max(100)
        .refine((items) => new Set(items.map((item) => item.variantId)).size === items.length, 'Each variant can only appear once'),
    shippingAddress: shippingAddressSchema,
    shippingMethod: z.string().min(1).max(80),
});

export type CheckoutDTO = z.infer<typeof checkoutSchema>;
