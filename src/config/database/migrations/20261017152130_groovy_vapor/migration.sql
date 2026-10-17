ALTER TABLE "product_images" ADD COLUMN "key" varchar(255);--> statement-breakpoint
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_url_key" UNIQUE("url");--> statement-breakpoint
ALTER TABLE "product_images" ADD CONSTRAINT "product_images_key_key" UNIQUE("key");