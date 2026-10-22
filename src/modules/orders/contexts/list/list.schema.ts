import { orderStatus } from '@config/database/schema';
import { PaginationSchema } from '@shared/dtos/pagination.dto';
import z from 'zod';
export const listOrderSchema = PaginationSchema.extend({
  status: z.enum(orderStatus.enumValues).optional(),
  orderNumber: z.string().trim().min(1).optional(),
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().min(1).optional(),
});
export type ListOrderDTO = z.infer<typeof listOrderSchema>;
