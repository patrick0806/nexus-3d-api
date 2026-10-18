ALTER TYPE "payment_status" ADD VALUE 'CANCELLED';--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "tracking_code" varchar(100);