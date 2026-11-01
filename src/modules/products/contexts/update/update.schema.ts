import { ProductStatus } from '@config/database/schema';
import z from 'zod';

export const updateProductSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().min(20).max(1000).optional(),
  status: z.enum([ProductStatus.ACTIVE, ProductStatus.ARCHIVED]).optional(),
  width: z.number().positive().optional(),
  height: z.number().positive().optional(),
  length: z.number().positive().optional(),
  weight: z.number().positive().optional(),
  categoryIds: z.array(z.uuid()).optional(),
  themeId: z.uuid().nullable().optional(),
});

export type UpdateProductDTO = z.infer<typeof updateProductSchema>;
