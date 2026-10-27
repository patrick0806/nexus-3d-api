CREATE TABLE IF NOT EXISTS "cep_addresses" (
	"cep" varchar(8) PRIMARY KEY NOT NULL,
	"state" varchar(2) NOT NULL,
	"city" varchar(150) NOT NULL,
	"neighborhood" varchar(150) NOT NULL,
	"street" varchar(255) NOT NULL,
	"service" varchar(50) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "cep_addresses_cep_idx" ON "cep_addresses" USING btree ("cep");
