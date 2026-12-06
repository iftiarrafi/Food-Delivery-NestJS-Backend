import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.Module.js";
import { OrdersController } from "./orders.controller.js";
import { OrdersService } from "./orders.service.js";


@Module({
    imports: [AuthModule],
    controllers:[OrdersController],
    providers:[OrdersService]
})
export class OrderModule{}