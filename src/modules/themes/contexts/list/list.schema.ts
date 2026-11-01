import { PaginationSchema } from '@shared/dtos/pagination.dto';
import z from 'zod';
export const listThemeSchema = PaginationSchema.extend({
  name: z.string().optional(),
  isActive: z.boolean().optional(),
});
export type ListThemeDTO = z.infer<typeof listThemeSchema>;
