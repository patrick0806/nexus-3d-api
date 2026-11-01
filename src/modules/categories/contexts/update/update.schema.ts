import z from 'zod';

export const updateCategorySchema = z.object({
  name: z.string().min(3).max(100).describe('Category name').optional(),
  isActive: z.boolean().describe('Status of updated category').optional(),
});

export type UpdateCategoryDTO = z.infer<typeof updateCategorySchema>;
