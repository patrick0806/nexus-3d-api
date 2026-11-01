import z from 'zod';

export const themeSchema = z
  .object({
    id: z.uuid(),
    name: z.string().min(3).max(100),
    slug: z.string().min(3).max(150),
    imageUrl: z.url().nullable(),
    imageKey: z.string().max(255).nullable(),
    isActive: z.boolean(),
    createdAt: z.iso.date() as unknown as z.ZodType<Date>,
    updatedAt: z.iso.date() as unknown as z.ZodType<Date>,
  })
  .describe('Theme details.');

export type ThemeDTO = z.infer<typeof themeSchema>;
