import z from 'zod';
export const updateTrackingSchema = z.object({
  trackingCode: z.string().trim().min(1).max(100),
});
export type UpdateTrackingDTO = z.infer<typeof updateTrackingSchema>;
