import z from 'zod';
export const generateThemeImageUrlSchema = z.object({
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});
export type GenerateThemeImageUrlDTO = z.infer<
  typeof generateThemeImageUrlSchema
>;
