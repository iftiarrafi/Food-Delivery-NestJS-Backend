import { BadRequestException, ForbiddenException, Inject, Injectable, NotFoundException } from "@nestjs/common";
import { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from '../db/schema/index.js'
import { CreateOrderDto } from "./dto/create-order.dto.js";
import { and, eq, inArray } from "drizzle-orm";
import { OrderStatus, UserRole } from "../types/index.js";
import { OrdersGateway } from "./orders.gateway.js";


@Injectable()
export class OrdersService {
    constructor(
        @Inject('DB') private db: NeonHttpDatabase<typeof schema>,
        private gateway: OrdersGateway
    ) { }

    async create(customerId: string, dto: CreateOrderDto) {
        const menuItemsIds = dto.items.map((i) => i.menuItemId)

        // fetching all menu-items from db
        const menuItems = await this.db
            .select()
            .from(schema.menuItems)
            .where(inArray(schema.menuItems.id, menuItemsIds))

        // verifying if all the items are actually in DB
        if (menuItems.length !== menuItemsIds.length) {
            throw new BadRequestException('One or more menu items not found');
        }
        // verifying if all the items are from same restaurant

        const allBelongsToSameRestaurant = menuItems.every((item) => item.restaurantId === dto.restaurantId)

        if (!allBelongsToSameRestaurant) {
            throw new BadRequestException(
                'All items must belong to the same restaurant',
            );
        }

        // calculating total server-side — never trust the client's price
        const total = dto.items.reduce((sum, orderItem) => {
            const menuItem = menuItems.find((m) => m.id === orderItem.menuItemId);
            if (!menuItem) return sum;
            return sum + parseFloat(menuItem.price) * parseInt(orderItem.quantity);
        }, 0);

        // Payment is assumed complete; the restaurant now needs to confirm preparation.
        const [order] = await this.db
            .insert(schema.orders)
            .values({
                customerId,
                restaurantId:dto.restaurantId,
                deliveryAddress:dto.deliveryAddress,
                totalAmount:total.toFixed(2),
                status: OrderStatus.CONFIRMED
            }).returning()
        
        // inserting all order items

        await this.db.insert(schema.orderItems).values(

            dto.items.map((item) =>{
                const menuItem = menuItems.find((m) => m.id === item.menuItemId)!
                return {
                    orderId: order.id,
                    menuItemId : item.menuItemId,
                    quantity: item.quantity,
                    unitPrice: menuItem.price
                }
            })
        )

        this.gateway.notifyRestaurant(order.restaurantId, 'order:update', order)
        return order
    }

    async findRestaurantOrders(ownerId: string) {
        const [restaurant] = await this.db
        .select()
        .from(schema.restaurants)
        .where(eq(schema.restaurants.ownerId, ownerId))

        if (!restaurant) throw new NotFoundException('Restaurant not found')

        return this.db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.restaurantId, restaurant.id))
    }

    async findReadyOrders() {
        return this.db
        .select()
        .from(schema.orders)
        .where(eq(schema.orders.status, OrderStatus.READY_FOR_DELIVERY))
    }

    async updateStatus(userId: string, role: UserRole, orderId: string, status: OrderStatus) {

        const [order] = await this.db
            .select()
            .from(schema.orders)
            .where(eq(schema.orders.id, orderId))

        if (!order) throw new NotFoundException('Order not found')

        if (role === UserRole.RESTAURANT_OWNER) {
            const [restaurant] = await this.db.select().from(schema.restaurants).where(eq(schema.restaurants.id, order.restaurantId))

            if (!restaurant || restaurant.ownerId !== userId) throw new ForbiddenException('You do not own this restaurant')

            const allowed: OrderStatus[] = order.status === OrderStatus.CONFIRMED
                ? [OrderStatus.COOKING, OrderStatus.CANCELLED]
                : order.status === OrderStatus.COOKING ? [OrderStatus.READY_FOR_DELIVERY] : []

            if (!allowed.includes(status)) throw new BadRequestException('Invalid restaurant order status transition')

        } else if (role === UserRole.DRIVER) {
            if (status === OrderStatus.DELIVERY_MAN_COMING && order.status === OrderStatus.READY_FOR_DELIVERY && !order.driverId) {
                // Claiming is conditional so two drivers cannot take the same order.
                const [claimed] = await this.db.update(schema.orders).set({driverId: userId, status, updatedAt: new Date()})
                    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.status, OrderStatus.READY_FOR_DELIVERY)))
                    .returning()

                if (!claimed) throw new BadRequestException('Order has already been claimed')

                await this.db.insert(schema.deliveries).values({
                    orderId: claimed.id,
                    driverId: userId,
                    payoutAmount: '60.00',
                    payoutCurrency: 'BDT',
                })

                this.notifyOrder(claimed)

                return claimed
            }
            if (order.driverId !== userId) throw new ForbiddenException('This order is assigned to another driver')

            const allowed: OrderStatus[] = order.status === OrderStatus.DELIVERY_MAN_COMING ? [OrderStatus.PICKED_UP]
                : order.status === OrderStatus.PICKED_UP ? [OrderStatus.DELIVERED] : []

            if (!allowed.includes(status)) throw new BadRequestException('Invalid driver order status transition')
        } else {
            throw new ForbiddenException('You cannot update this order')
        }

        const [updated] = await this.db.update(schema.orders).set({status, updatedAt: new Date()})
            .where(eq(schema.orders.id, orderId)).returning()

        if (status === OrderStatus.PICKED_UP || status === OrderStatus.DELIVERED) {
            const deliveryUpdate = status === OrderStatus.PICKED_UP
                ? { pickedUpAt: new Date(), updatedAt: new Date() }
                : { deliveredAt: new Date(), updatedAt: new Date() }
            await this.db.update(schema.deliveries)
                .set(deliveryUpdate)
                .where(and(eq(schema.deliveries.orderId, orderId), eq(schema.deliveries.driverId, userId)))
        }

        this.notifyOrder(updated)
        return updated
    }

    private notifyOrder(order: schema.Order) {

        this.gateway.notifyCustomer(order.customerId, 'order:update', order)

        this.gateway.notifyRestaurant(order.restaurantId, 'order:update', order)

        if (order.status === OrderStatus.READY_FOR_DELIVERY) {
            this.gateway.notifyDrivers('order:ready', order)
        }
        if (order.driverId) {
            this.gateway.notifyDriver(order.driverId, 'order:update', order)
        } 
    }
}
