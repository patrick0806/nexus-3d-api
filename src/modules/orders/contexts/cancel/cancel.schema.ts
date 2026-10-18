import z from 'zod';
export const cancelOrderSchema = z.object({});
export type CancelOrderDTO = z.infer<typeof cancelOrderSchema>;
