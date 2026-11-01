import z from 'zod';
export const createThemeSchema = z.object({
  name: z.string().min(3).max(100),
  isActive: z.boolean().default(true),
});
export type CreateThemeDTO = z.infer<typeof createThemeSchema>;
