import { orderStatus } from '@config/database/schema';
import z from 'zod';
export const updateOrderStatusSchema = z.object({
  status: z.enum(orderStatus.enumValues),
});
export type UpdateOrderStatusDTO = z.infer<typeof updateOrderStatusSchema>;
