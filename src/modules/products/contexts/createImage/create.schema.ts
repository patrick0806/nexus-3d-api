import z from 'zod';

export const createProductImageSchema = z.object({
    url: z.url(),
    key: z.string().min(1).max(255),
    variantId: z.uuid().optional(),
    altText: z.string().max(255).nullable().optional(),
    position: z.number().int().nonnegative().default(0),
});

export type CreateProductImageDTO = z.infer<typeof createProductImageSchema>;
