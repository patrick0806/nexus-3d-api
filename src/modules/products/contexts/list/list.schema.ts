import { ProductStatus } from '@config/database/schema';
import { PaginationSchema } from '@shared/dtos/pagination.dto';
import z from 'zod';

export const listProductSchema = PaginationSchema.extend({
  name: z.string().optional(),
  status: z.enum([ProductStatus.ACTIVE, ProductStatus.ARCHIVED]).optional(),
  categoryId: z.uuid().optional(),
  themeId: z.uuid().optional(),
});

export type ListProductRequestDTO = z.infer<typeof listProductSchema>;
