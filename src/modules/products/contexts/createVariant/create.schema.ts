import { ProductStatus } from '@config/database/schema';
import z from 'zod';

export const createProductVariantSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().min(1).optional(),
  status: z.enum([ProductStatus.ACTIVE, ProductStatus.ARCHIVED]).optional(),
  price: z.number().nonnegative(),
  stock: z.number().int().nonnegative(),
  discount: z.number().nonnegative().default(0),
  discountType: z.enum(['PERCENTAGE', 'FIXED']).default('PERCENTAGE'),
  attributes: z.record(z.string(), z.string()).optional(),
});

export type CreateProductVariantDTO = z.infer<
  typeof createProductVariantSchema
>;
