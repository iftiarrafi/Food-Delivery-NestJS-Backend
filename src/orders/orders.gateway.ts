import { OnGatewayConnection, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { JwtService } from '@nestjs/jwt';
import { Server, Socket } from 'socket.io';
import { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import * as schema from '../db/schema/index.js';
import { eq } from 'drizzle-orm';
import { Inject } from '@nestjs/common';

@WebSocketGateway({ namespace: '/orders', cors: { origin: '*' } })
export class OrdersGateway implements OnGatewayConnection {
    @WebSocketServer() server!: Server;

    constructor(
        private jwt: JwtService,
        @Inject('DB') private db: NeonHttpDatabase<typeof schema>,
    ) { }

    async handleConnection(client: Socket) {
        try {
            const token = client.handshake.auth?.token as string | undefined;
            if (!token) throw new Error('Missing token');

            const user = await this.jwt.verifyAsync<{ sub: string; role: string }>(token);

            client.join(`user:${user.sub}`);

            if (user.role === 'DRIVER') {
                const [driver] = await this.db.select({ isOnline: schema.users.isOnline })
                    .from(schema.users).where(eq(schema.users.id, user.sub));
                if (driver?.isOnline) client.join('drivers');
            }

            if (user.role === 'RESTAURANT_OWNER') {
                const [restaurant] = await this.db.select().from(schema.restaurants).where(eq(schema.restaurants.ownerId, user.sub));
                if (restaurant) client.join(`restaurant:${restaurant.id}`);
            }
        } catch {
            client.disconnect(true);
        }
    }

    notifyCustomer(customerId: string, event: string, order: unknown) {
        this.server.to(`user:${customerId}`).emit(event, order);
    }
    notifyDriver(driverId: string, event: string, order: unknown) {
        this.server.to(`user:${driverId}`).emit(event, order);
    }
    notifyRestaurant(restaurantId: string, event: string, order: unknown) {
        this.server.to(`restaurant:${restaurantId}`).emit(event, order);
    }
    notifyDrivers(event: string, order: unknown) {
        this.server.to('drivers').emit(event, order);
    }

    async setDriverAvailability(driverId: string, isActive: boolean) {
        const sockets = await this.server.in(`user:${driverId}`).fetchSockets();
        for (const socket of sockets) {
            if (isActive) socket.join('drivers');
            else socket.leave('drivers');
        }
        if (isActive) {
            const readyOrders = await this.db.select().from(schema.orders)
                .where(eq(schema.orders.status, 'READY_FOR_DELIVERY'));
            this.server.to(`user:${driverId}`).emit('orders:ready', readyOrders);
        }
    }
}
