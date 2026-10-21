CREATE TYPE "discount_type" AS ENUM('PERCENTAGE', 'FIXED');--> statement-breakpoint
CREATE TABLE "coupons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"code" varchar(50) NOT NULL UNIQUE,
	"discount_type" "discount_type" NOT NULL,
	"discount_value" numeric(10,2) NOT NULL,
	"minimum_subtotal" numeric(12,2) DEFAULT '0.00' NOT NULL,
	"max_uses" integer,
	"used_count" integer DEFAULT 0 NOT NULL,
	"starts_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "discount_type" "discount_type" DEFAULT 'PERCENTAGE'::"discount_type" NOT NULL;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "coupon_code" varchar(50);--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "coupon_discount_amount" numeric(12,2) DEFAULT '0.00' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_variants" ALTER COLUMN "discount" SET DATA TYPE numeric(10,2) USING "discount"::numeric(10,2);--> statement-breakpoint
ALTER TABLE "product_variants" ALTER COLUMN "discount" SET DEFAULT '0.00';--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "chk_product_variants_discount_nonnegative" CHECK ("discount" >= 0);--> statement-breakpoint
ALTER TABLE "product_variants" ADD CONSTRAINT "chk_product_variants_percentage_discount_valid" CHECK ("discount_type" = 'FIXED' OR "discount" <= 100);