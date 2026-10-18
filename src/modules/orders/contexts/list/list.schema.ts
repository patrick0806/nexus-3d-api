import { orderStatus } from '@config/database/schema';
import { PaginationSchema } from '@shared/dtos/pagination.dto';
import z from 'zod';
export const listOrderSchema = PaginationSchema.extend({
  status: z.enum(orderStatus.enumValues).optional(),
});
export type ListOrderDTO = z.infer<typeof listOrderSchema>;
