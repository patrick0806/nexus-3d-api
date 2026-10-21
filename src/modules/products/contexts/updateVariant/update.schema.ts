import { ProductStatus } from '@config/database/schema';
import z from 'zod';

export const updateProductVariantSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().min(1).optional(),
  price: z.number().nonnegative().optional(),
  status: z.enum([ProductStatus.ACTIVE, ProductStatus.ARCHIVED]).optional(),
  stock: z.number().int().nonnegative().optional(),
  discount: z.number().nonnegative().optional(),
  discountType: z.enum(['PERCENTAGE', 'FIXED']).optional(),
  attributes: z.record(z.string(), z.string()).optional(),
});

export type UpdateProductVariantDTO = z.infer<
  typeof updateProductVariantSchema
>;
