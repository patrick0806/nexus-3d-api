CREATE TABLE "melhor_envio_tokens" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"access_token" text NOT NULL,
	"refresh_token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"refresh_expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

ALTER TABLE "products" ADD COLUMN "width" numeric(10, 2) DEFAULT '10' NOT NULL;
ALTER TABLE "products" ADD COLUMN "height" numeric(10, 2) DEFAULT '10' NOT NULL;
ALTER TABLE "products" ADD COLUMN "length" numeric(10, 2) DEFAULT '10' NOT NULL;
ALTER TABLE "products" ADD COLUMN "weight" numeric(10, 3) DEFAULT '1' NOT NULL;

ALTER TABLE "orders" ADD COLUMN "melhor_envio_order_id" varchar(100);
ALTER TABLE "orders" ADD COLUMN "melhor_envio_status" varchar(40);
ALTER TABLE "orders" ADD COLUMN "melhor_envio_data" jsonb;
CREATE UNIQUE INDEX "orders_melhor_envio_order_id_unique"
  ON "orders" ("melhor_envio_order_id")
  WHERE "melhor_envio_order_id" IS NOT NULL;
