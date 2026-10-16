import z from "zod";

export const createCategorySchema = z.object({
    name: z.string().min(3).max(100).describe('Category name'),
    isActive: z.boolean().describe('Status of created category')
})

export type CreateCategoryDTO = z.infer<typeof createCategorySchema>