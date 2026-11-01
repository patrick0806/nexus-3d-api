import z from 'zod';
export const updateThemeSchema = z.object({
  name: z.string().min(3).max(100).optional(),
  isActive: z.boolean().optional(),
});
export type UpdateThemeDTO = z.infer<typeof updateThemeSchema>;
