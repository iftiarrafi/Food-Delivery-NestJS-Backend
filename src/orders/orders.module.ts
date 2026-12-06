import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.Module.js";
import { OrdersController } from "./orders.controller.js";
import { OrdersService } from "./orders.service.js";
import { OrdersGateway } from "./orders.gateway.js";


@Module({
    imports: [AuthModule],
    controllers:[OrdersController],
    providers:[OrdersService, OrdersGateway]
})
export class OrderModule{}
