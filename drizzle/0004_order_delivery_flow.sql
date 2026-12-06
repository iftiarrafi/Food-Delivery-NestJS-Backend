ALTER TYPE "public"."order_status" RENAME TO "order_status_old";--> statement-breakpoint
CREATE TYPE "public"."order_status" AS ENUM('CONFIRMED', 'COOKING', 'READY_FOR_DELIVERY', 'DELIVERY_MAN_COMING', 'PICKED_UP', 'DELIVERED', 'CANCELLED');--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "status" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "status" TYPE "public"."order_status" USING (
  CASE "status"::text
    WHEN 'PREPARING' THEN 'COOKING'
    WHEN 'READY' THEN 'READY_FOR_DELIVERY'
    WHEN 'PENDING' THEN 'CONFIRMED'
    ELSE "status"::text
  END
)::"public"."order_status";--> statement-breakpoint
ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'CONFIRMED';--> statement-breakpoint
DROP TYPE "public"."order_status_old";
