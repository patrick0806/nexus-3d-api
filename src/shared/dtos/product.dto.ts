import z from 'zod';
import { categorySchema } from './category.dto';
import { themeSchema } from './theme.dto';

const productStatusSchema = z.enum(['ACTIVE', 'ARCHIVED']);
export type ProductStatusDTO = z.infer<typeof productStatusSchema>;

const timestamps = {
  createdAt: z.iso.date().describe('Creation timestamp.'),
  updatedAt: z.iso.date().describe('Last update timestamp.'),
};

export const productVariantSchema = z
  .object({
    id: z.uuid().describe('Product variant identifier.'),
    productId: z.uuid().describe('Parent product identifier.'),
    name: z.string().min(1).max(100).describe('Variant name.'),
    description: z.string().describe('Variant description.'),
    sku: z.string().describe('Variant stock keeping unit.'),
    // PostgreSQL numeric values are returned as strings by the node-postgres driver.
    price: z.string().describe('Variant price.'),
    status: productStatusSchema.describe('Variant status.'),
    stock: z.number().int().nonnegative().describe('Available stock.'),
    discount: z.string().describe('Discount value.'),
    discountType: z
      .enum(['PERCENTAGE', 'FIXED'])
      .describe('Discount calculation type.'),
    attributes: z
      .record(z.string(), z.string())
      .describe('Variant attributes.'),
    ...timestamps,
  })
  .describe('Product variant details.');

export type ProductVariantDTO = z.infer<typeof productVariantSchema>;

export const productImageSchema = z
  .object({
    id: z.uuid().describe('Product image identifier.'),
    productId: z.uuid().describe('Product identifier.'),
    variantId: z.uuid().nullable().describe('Optional variant identifier.'),
    url: z.url().describe('Image URL.'),
    altText: z.string().max(255).nullable().describe('Alternative image text.'),
    position: z
      .number()
      .int()
      .nonnegative()
      .describe('Image display position.'),
    ...timestamps,
  })
  .describe('Product image details.');

export type ProductImageDTO = z.infer<typeof productImageSchema>;

export const productCategorySchema = z
  .object({
    productId: z.uuid().describe('Product identifier.'),
    categoryId: z.uuid().describe('Category identifier.'),
    ...timestamps,
  })
  .describe('Product-category association details.');

export type ProductCategoryDTO = z.infer<typeof productCategorySchema>;

export const productSchema = z
  .object({
    id: z.uuid().describe('Product identifier.'),
    name: z.string().min(1).max(100).describe('Product name.'),
    description: z.string().describe('Product description.'),
    slug: z.string().min(1).max(150).describe('Product slug.'),
    sku: z.string().describe('Product stock keeping unit.'),
    status: productStatusSchema.describe('Product status.'),
    width: z.string().describe('Package width in centimeters.'),
    height: z.string().describe('Package height in centimeters.'),
    length: z.string().describe('Package length in centimeters.'),
    weight: z.string().describe('Package weight in kilograms.'),
    categories: z.array(categorySchema),
    theme: themeSchema.nullable(),
    variants: z.array(productVariantSchema),
    images: z.array(productImageSchema),
    ...timestamps,
  })
  .describe('Product details.');

export type ProductDTO = z.infer<typeof productSchema>;

export const productSummarySchema = productSchema.omit({
  categories: true,
  variants: true,
  images: true,
});
export type ProductSummaryDTO = z.infer<typeof productSummarySchema>;
