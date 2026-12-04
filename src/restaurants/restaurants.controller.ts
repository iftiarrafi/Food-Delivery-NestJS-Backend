import { Body, Controller, Get, Param, Patch, Post, Query, Request, UseGuards } from "@nestjs/common";
import { RestaurantService } from "./restaurants.service.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { JwtPayload, UserRole } from "../types/index.js";
import { Request as ExpressRequest } from "express";
import { CreateRestaurantDto } from "./dto/create-restaurant.dto.js";
import { UpdateRestaurantDto } from "./dto/update-restaurant.dto.js";
import { PaginationQueryDto } from "./dto/pagination-query.dto.js";


type AuthRequest = ExpressRequest & {user : JwtPayload}

@Controller('restaurants')
@UseGuards(JwtAuthGuard)
export class RestaurantController {
    constructor(
        private restaurantService : RestaurantService
    ){}

    // create restaurant POST Api
    @Post()
    @UseGuards(RolesGuard)
    @Roles(UserRole.RESTAURANT_OWNER)
    create(
        @Request() req : AuthRequest,
        @Body() dto : CreateRestaurantDto
    ){
        return this.restaurantService.create(req.user.sub , dto)
    }

    // find User specific restaurant 
    @Get('mine')
    @UseGuards(RolesGuard)
    @Roles(UserRole.RESTAURANT_OWNER)
    findMineRestaurant(
        @Request() req : AuthRequest
    ){
        return this.restaurantService.findMineRestaurant(req.user.sub)
    }

    // find specific restaurant
    @Get(':id')
    findRestaurantById(
        @Param('id') id:string 
    ){
        return this.restaurantService.findRestaurantById(id)
    }

    //find all restaurant

    @Get('')
    findAll(
        @Query() query : PaginationQueryDto
    ){
        const page = query.page ?? 1
        const limit = query.limit ?? 10
        return this.restaurantService.findAll(query.search , page , limit)
    }

    // update restaurant information

    @Patch(':id')
    @UseGuards(RolesGuard)
    @Roles(UserRole.RESTAURANT_OWNER)
    updateRestaurant(
        @Param('id') id : string,
        @Request() req : AuthRequest,
        @Body() dto : UpdateRestaurantDto,
    ){
        return this.restaurantService.updateRestaurant(id , req.user.sub , dto)
    }

}