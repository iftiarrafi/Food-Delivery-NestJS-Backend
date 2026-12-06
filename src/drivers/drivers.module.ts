import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.Module.js';
import { OrdersGateway } from '../orders/orders.gateway.js';
import { DriversController } from './drivers.controller.js';
import { DriversService } from './drivers.service.js';

@Module({
    imports: [AuthModule],
    controllers: [DriversController],
    providers: [DriversService, OrdersGateway],
})
export class DriversModule {}
