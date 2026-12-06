ALTER TABLE "deliveries" ALTER COLUMN "payout_amount" SET DEFAULT '60.00';--> statement-breakpoint
UPDATE "deliveries" SET "payout_amount" = '60.00' WHERE "payout_amount" IS NULL;--> statement-breakpoint
ALTER TABLE "deliveries" ALTER COLUMN "payout_amount" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "deliveries" ADD COLUMN "payout_currency" text DEFAULT 'BDT' NOT NULL;
