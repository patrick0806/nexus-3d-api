CREATE TYPE "payment_method" AS ENUM('CARD', 'PIX');--> statement-breakpoint
ALTER TYPE "payment_provider" ADD VALUE 'MERCADO_PAGO';--> statement-breakpoint
ALTER TYPE "payment_provider" ADD VALUE 'ASAAS';--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "method" "payment_method" DEFAULT 'PIX' NOT NULL;--> statement-breakpoint
ALTER TABLE "payments" ALTER COLUMN "method" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "installments" integer DEFAULT 1 NOT NULL;
