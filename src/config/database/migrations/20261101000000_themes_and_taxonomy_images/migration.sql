CREATE TABLE "themes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"slug" varchar(150) NOT NULL,
	"image_url" text,
	"image_key" varchar(255),
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "themes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "image_url" text;
--> statement-breakpoint
ALTER TABLE "categories" ADD COLUMN "image_key" varchar(255);
--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "theme_id" uuid;
--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_theme_id_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "themes"("id") ON DELETE set null;
--> statement-breakpoint
CREATE INDEX "themes_slug_idx" ON "themes" USING btree ("slug");
