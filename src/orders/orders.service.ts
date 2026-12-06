import { BadRequestException, Inject, Injectable } from "@nestjs/common";
import { NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from '../db/schema/index.js'
import { CreateOrderDto } from "./dto/create-order.dto.js";
import { inArray } from "drizzle-orm";


@Injectable()
export class OrdersService {
    constructor(
        @Inject('DB') private db: NeonHttpDatabase<typeof schema>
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

        const allBelongsToSameRestaurant = menuItems.every(
            (item) => {
                item.restaurantId === dto.restaurantId
            }
        )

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

        // inserting order, setting to 'CONFIRMED' until payment gateway integration
        const [order] = await this.db
            .insert(schema.orders)
            .values({
                customerId,
                restaurantId:dto.restaurantId,
                deliveryAddress:dto.deliveryAddress,
                totalAmount:total.toFixed(2),
                status:'CONFIRMED'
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

        return order
    }
}