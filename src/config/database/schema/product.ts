import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import z from 'zod';
import { categories } from './categoiry';
import { themes } from './theme';

export const productStatus = pgEnum('product_status', ['ACTIVE', 'ARCHIVED']);

export const discountType = pgEnum('discount_type', ['PERCENTAGE', 'FIXED']);

export const products = pgTable(
  'products',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    name: varchar('name', { length: 100 }).notNull(),
    description: text().notNull(),
    slug: varchar('slug', { length: 150 }).notNull().unique(),
    sku: varchar('sku').notNull().unique(),
    status: productStatus('status').notNull().default('ARCHIVED'),
    themeId: uuid('theme_id').references(() => themes.id, {
      onDelete: 'set null',
    }),
    width: numeric('width', { precision: 10, scale: 2 })
      .notNull()
      .default('10'),
    height: numeric('height', { precision: 10, scale: 2 })
      .notNull()
      .default('10'),
    length: numeric('length', { precision: 10, scale: 2 })
      .notNull()
      .default('10'),
    weight: numeric('weight', { precision: 10, scale: 3 })
      .notNull()
      .default('1'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index('status_idx').on(t.status)],
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, {
        onDelete: 'cascade',
      }),
    name: varchar('name', { length: 100 }).notNull(),
    description: text().notNull(),
    sku: varchar('sku').notNull().unique(),
    price: numeric('price', { precision: 10, scale: 2 }).notNull(),
    status: productStatus('status').notNull().default('ACTIVE'),
    stock: integer('stock').notNull().default(0),
    discount: numeric('discount', { precision: 10, scale: 2 })
      .notNull()
      .default('0.00'),
    discountType: discountType('discount_type').notNull().default('PERCENTAGE'),
    attributes: jsonb('attributes')
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index('idx_product_variants_product_id').on(t.productId),
    index('idx_product_variants_status').on(t.status),
    check('chk_product_variants_price_nonnegative', sql`${t.price} >= 0`),
    check('chk_product_variants_stock_nonnegative', sql`${t.stock} >= 0`),
    check('chk_product_variants_discount_nonnegative', sql`${t.discount} >= 0`),
    check(
      'chk_product_variants_percentage_discount_valid',
      sql`${t.discountType} = 'FIXED' OR ${t.discount} <= 100`,
    ),
    unique('uq_product_variants_id_product').on(t.id, t.productId),
  ],
);

export const productImages = pgTable(
  'product_images',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, {
        onDelete: 'cascade',
      }),
    variantId: uuid('variant_id').references(() => productVariants.id, {
      onDelete: 'cascade',
    }),
    url: text('url').notNull().unique(),
    key: varchar('key', { length: 255 }).unique(),
    altText: varchar('alt_text', { length: 255 }),
    position: integer('position').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index('idx_product_images_product_position').on(t.productId, t.position),

    index('idx_product_images_variant_id').on(t.variantId),

    check('chk_product_images_position_nonnegative', sql`${t.position} >= 0`),
    foreignKey({
      name: 'fk_product_images_variant_product',
      columns: [t.variantId, t.productId],
      foreignColumns: [productVariants.id, productVariants.productId],
    }).onDelete('cascade'),
  ],
);
export const productCategories = pgTable(
  'product_categories',
  {
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, {
        onDelete: 'cascade',
      }),
    categoryId: uuid('category_id')
      .notNull()
      .references(() => categories.id, {
        onDelete: 'restrict',
      }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      name: 'pk_product_categories',
      columns: [t.productId, t.categoryId],
    }),

    index('idx_product_categories_category_id').on(t.categoryId),
  ],
);

export const ProductStatus = z.enum(productStatus.enumValues).enum;
export type Product = typeof products.$inferSelect;
export type NewProduct = typeof products.$inferInsert;
export type ProductVariation = typeof productVariants.$inferSelect;
export type NewProductVariation = typeof productVariants.$inferInsert;
export type ProductImage = typeof productImages.$inferSelect;
export type NewProductImage = typeof productImages.$inferInsert;
export type ProductCategory = typeof productCategories.$inferSelect;
export type NewProductCategory = typeof productCategories.$inferInsert;
