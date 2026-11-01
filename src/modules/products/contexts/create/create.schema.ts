import { ProductStatus } from '@config/database/schema';
import z from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(1).max(100).describe('Product name.'),
  description: z.string().min(20).max(1000).describe('Product description.'),
  status: z
    .enum([ProductStatus.ACTIVE, ProductStatus.ARCHIVED])
    .describe('Product status.'),
  width: z.number().positive().default(10),
  height: z.number().positive().default(10),
  length: z.number().positive().default(10),
  weight: z.number().positive().default(1),
  price: z.number().nonnegative().describe('Variant price.'),
  stock: z.number().int().nonnegative().describe('Available stock.'),
  discount: z.number().nonnegative().default(0).describe('Discount value.'),
  discountType: z.enum(['PERCENTAGE', 'FIXED']).default('PERCENTAGE'),
  attributes: z
    .record(z.string(), z.string())
    .describe('Variant attributes.')
    .optional(),
  categoryId: z.uuid().describe('category id'),
  themeId: z.uuid().nullable().optional().describe('optional theme id'),
});

export type CreateProductDTO = z.infer<typeof createProductSchema>;
