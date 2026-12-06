import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema/index.js';
import { OrdersGateway } from '../orders/orders.gateway.js';

@Injectable()
export class DriversService {
    constructor(
        @Inject('DB') private db: NeonHttpDatabase<typeof schema>,
        private gateway: OrdersGateway,
    ) {}

    async setAvailability(driverId: string, isActive: boolean) {
        const [driver] = await this.db.update(schema.users)
            .set({ isOnline: isActive, updatedAt: new Date() })
            .where(eq(schema.users.id, driverId))
            .returning({ id: schema.users.id, isOnline: schema.users.isOnline });

        if (!driver) throw new NotFoundException('Driver not found');
        await this.gateway.setDriverAvailability(driverId, isActive);
        return { isActive: driver.isOnline };
    }

    async getDeliveries(driverId: string) {
        return this.db.select().from(schema.deliveries)
            .where(eq(schema.deliveries.driverId, driverId));
    }
}
