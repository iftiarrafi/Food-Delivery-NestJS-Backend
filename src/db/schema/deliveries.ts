import { numeric, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { orders } from './orders.js';
import { users } from './users.js';

export const deliveryPayoutStatusEnum = pgEnum('delivery_payout_status', ['PENDING', 'PAID']);

export const deliveries = pgTable('deliveries', {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id').notNull().unique().references(() => orders.id, { onDelete: 'cascade' }),
    driverId: uuid('driver_id').notNull().references(() => users.id),
    assignedAt: timestamp('assigned_at').defaultNow().notNull(),
    pickedUpAt: timestamp('picked_up_at'),
    deliveredAt: timestamp('delivered_at'),
    payoutAmount: numeric('payout_amount', { precision: 10, scale: 2 }).notNull().default('60.00'),
    payoutCurrency: text('payout_currency').notNull().default('BDT'),
    payoutStatus: deliveryPayoutStatusEnum('payout_status').notNull().default('PENDING'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export type Delivery = typeof deliveries.$inferSelect;
export type NewDelivery = typeof deliveries.$inferInsert;
