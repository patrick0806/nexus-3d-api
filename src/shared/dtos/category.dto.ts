import z from 'zod';

export const categorySchema = z.object({
  id: z.uuid().describe('category id'),
  name: z.string().min(3).max(100).describe('category name'),
  slug: z.string().min(3).max(150).describe('slug for route find'),
  imageUrl: z.url().nullable(),
  imageKey: z.string().max(255).nullable(),
  isActive: z.boolean().describe('Flag about category status'),
  createdAt: z.iso.date() as unknown as Date,
  updatedAt: z.iso.date() as unknown as Date,
});

export type CategoryDTO = z.infer<typeof categorySchema>;
