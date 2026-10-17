import { ProductStatus } from "@config/database/schema";
import z from "zod";

export const createProductSchema = z.object({
    name: z.string().min(1).max(100).describe('Product name.'),
    description: z.string().min(20).max(1000).describe('Product description.'),
    slug: z.string().min(1).max(150).describe('Product slug.'),
    status: z.enum([ProductStatus.ACTIVE, ProductStatus.ARCHIVED]).describe('Product status.'),
    price: z.number().nonnegative().describe('Variant price.'),
    stock: z.number().int().nonnegative().describe('Available stock.'),
    discount: z.number().int().nonnegative().describe('Discount amount.'),
    attributes: z.record(z.string(), z.string()).describe('Variant attributes.'),
    categoryId: z.uuid().describe('category id')
});

export type CreateProductDTO = z.infer<typeof createProductSchema>;
