import z from 'zod';
export const generateCategoryImageUrlSchema = z.object({
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
});
export type GenerateCategoryImageUrlDTO = z.infer<
  typeof generateCategoryImageUrlSchema
>;
