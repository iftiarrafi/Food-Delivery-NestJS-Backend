import { Body, Controller, Get, Param, Patch, Post, Request, UseGuards } from "@nestjs/common";
import { OrdersService } from "./orders.service.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { JwtPayload, UserRole } from "../types/index.js";

import { Request as ExpressRequest } from "express";
import { CreateOrderDto } from "./dto/create-order.dto.js";
import { UpdateStatusDto } from "./dto/update-status.dto.js";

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

    @Get('restaurant/mine')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.RESTAURANT_OWNER)
    restaurantOrders(@Request() req: AuthRequest) {
        return this.orderService.findRestaurantOrders(req.user.sub)
    }

    @Get('ready-for-delivery')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.DRIVER)
    readyOrders() {
        return this.orderService.findReadyOrders()
    }

    @Patch(':id/status')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(UserRole.RESTAURANT_OWNER, UserRole.DRIVER)
    updateStatus(@Request() req: AuthRequest, @Param('id') id: string, @Body() dto: UpdateStatusDto) {
        return this.orderService.updateStatus(req.user.sub, req.user.role as UserRole, id, dto.status)
    }

    
}
