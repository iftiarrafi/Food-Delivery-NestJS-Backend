import { Body, Controller, Post, Request, UseGuards } from "@nestjs/common";
import { OrdersService } from "./orders.service.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { JwtPayload, UserRole } from "../types/index.js";

import { Request as ExpressRequest } from "express";
import { CreateOrderDto } from "./dto/create-order.dto.js";

type AuthRequest = ExpressRequest & {user : JwtPayload}

@Controller('orders')
export class OrdersController {
    constructor(
        private orderService : OrdersService
    ){}

    //create order first
    @Post()
    @UseGuards(JwtAuthGuard , RolesGuard)
    @Roles(UserRole.CUSTOMER)
    create(
        @Request() req : AuthRequest,
        @Body() dto : CreateOrderDto
    ){
        return this.orderService.create(req.user.sub , dto)
    }

    
}