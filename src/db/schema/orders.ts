import {
    numeric,
    pgEnum,
    pgTable,
    text,
    timestamp,
    uuid,
} from 'drizzle-orm/pg-core';
import { menuItems } from './menus.js';
import { restaurants } from './restaurants.js';
import { users } from './users.js';


export const orderStatusEnum = pgEnum('order_status' , [
    'CONFIRMED', 'COOKING', 'READY_FOR_DELIVERY', 'DELIVERY_MAN_COMING', 'PICKED_UP', 'DELIVERED', 'CANCELLED'
])

export const orders = pgTable('orders', {
    id: uuid('id').primaryKey().defaultRandom(),
    customerId: uuid('customer_id')
    .notNull()
    .references(() => users.id),
    restaurantId: uuid('restaurant_id')
        .notNull()
        .references(() => restaurants.id),
    driverId: uuid('driver_id').references(() => users.id),
    status: orderStatusEnum('status').notNull().default('CONFIRMED'),
    totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
    deliveryAddress: text('delivery_address').notNull(),
    stripePaymentIntentId: text('stripe_payment_intent_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const orderItems = pgTable('order_items', {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
        .notNull()
        .references(() => orders.id, { onDelete: 'cascade' }),
    menuItemId: uuid('menu_item_id')
        .notNull()
        .references(() => menuItems.id),
    quantity: numeric('quantity').notNull(),
    unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
});

export type Order = typeof orders.$inferSelect;
export type NewOrder = typeof orders.$inferInsert;
export type OrderItem = typeof orderItems.$inferSelect;
export type NewOrderItem = typeof orderItems.$inferInsert;
