CREATE TABLE "webhook_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"provider" text NOT NULL,
	"event_id" text NOT NULL,
	"payment_id" text NOT NULL,
	"type" text,
	"status" text DEFAULT 'PROCESSING' NOT NULL,
	"error" text,
	"received_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE UNIQUE INDEX "webhook_events_provider_event_id_unique" ON "webhook_events" ("provider", "event_id");
--> statement-breakpoint
CREATE INDEX "webhook_events_status_idx" ON "webhook_events" ("status");
--> statement-breakpoint
CREATE INDEX "webhook_events_payment_id_idx" ON "webhook_events" ("payment_id");
