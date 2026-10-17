
import { defineRelations } from "drizzle-orm";
import * as schema from "./index";

export const dbRelations = defineRelations(schema, (r) => ({
    products: {
        variants: r.many.productVariants({
            from: r.products.id,
            to: r.productVariants.productId,
        }),

        images: r.many.productImages({
            from: r.products.id,
            to: r.productImages.productId,
        }),

        productCategories: r.many.productCategories(),

        // Relação N:N direta, atravessando productCategories.
        categories: r.many.categories({
            from: r.products.id.through(
                r.productCategories.productId,
            ),
            to: r.categories.id.through(
                r.productCategories.categoryId,
            ),
        }),
    },

    productVariants: {
        product: r.one.products({
            from: r.productVariants.productId,
            to: r.products.id,
        }),

        images: r.many.productImages({
            from: r.productVariants.id,
            to: r.productImages.variantId,
        }),
    },

    productImages: {
        product: r.one.products({
            from: r.productImages.productId,
            to: r.products.id,
        }),

        variant: r.one.productVariants({
            from: r.productImages.variantId,
            to: r.productVariants.id,
        }),
    },

    productCategories: {
        product: r.one.products({
            from: r.productCategories.productId,
            to: r.products.id,
        }),

        category: r.one.categories({
            from: r.productCategories.categoryId,
            to: r.categories.id,
        }),
    },
}));
