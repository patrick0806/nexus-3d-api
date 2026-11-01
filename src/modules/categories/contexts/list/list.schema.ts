import z from 'zod';

export const listSchema = z.object({
  page: z.number().min(1).default(1).describe('Page to search'),
  pageSize: z
    .number()
    .min(1)
    .default(10)
    .describe('Amount of elements per page'),
  name: z.string().optional(),
  isActive: z.boolean().optional(),
});

export type ListRequestDTO = z.infer<typeof listSchema>;
