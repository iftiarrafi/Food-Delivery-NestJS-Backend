import { Body, Controller, Delete, Get, Param, Patch, Post, Request, UseGuards } from "@nestjs/common";
import { MenuService } from "./menu.services.js";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard.js";
import { RolesGuard } from "../auth/guards/roles.guard.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { JwtPayload, UserRole } from "../types/index.js";
import { Request as ExpressRequest } from "express";
import { CreateCategoryDto } from "./dto/create-category.dto.js";
import { CreateMenuItemDto } from "./dto/create-menu-item.dto.js";
import { UpdateMenuItemDto } from "./dto/update-menu-item.dto.js";

type AuthRequest = ExpressRequest & {user : JwtPayload}

@Controller('menu')
export class MenuController {
    constructor(
        private menuService : MenuService
    ){}

    @Post('categories')
    @UseGuards(JwtAuthGuard , RolesGuard)
    @Roles(UserRole.RESTAURANT_OWNER)
    createCategory(
        @Request() req : AuthRequest,
        @Body() dto : CreateCategoryDto
    ){
        return this.menuService.createCategories(req.user.sub , dto)
    }

    @Get('categories/:restaurantId')
    @UseGuards(JwtAuthGuard)
    getCategoriesByRestaurantId(
        @Param('restaurantId') restaurantId:string
    ){
        return this.menuService.getCategoriesByRestaurantId(restaurantId)
    }


    // ------------------------Item-----------------
    @Post('items')
    @UseGuards(JwtAuthGuard , RolesGuard)
    @Roles(UserRole.RESTAURANT_OWNER)
    createItem(
        @Request() req : AuthRequest,
        @Body() dto : CreateMenuItemDto
    ){
        return this.menuService.createItem(req.user.sub , dto)
    }

    @Get('items/:restaurantId')
    @UseGuards(JwtAuthGuard)
    getItemsByRestaurantId(
        @Param('restaurantId') restaurantId:string
    ){
        return this.menuService.getItemsByRestaurantId(restaurantId)
    }

    @Patch('items/:id')
    @UseGuards(JwtAuthGuard , RolesGuard)
    @Roles(UserRole.RESTAURANT_OWNER)
    updateItem(
        @Param('id') id :string,
        @Request() req : AuthRequest,
        @Body() dto : UpdateMenuItemDto
    ){
        return this.menuService.updateItem(id , req.user.sub , dto)
    }

    @Delete('items/:id')
    @UseGuards(JwtAuthGuard , RolesGuard)
    @Roles(UserRole.RESTAURANT_OWNER)
    deleteItem(
        @Param('id') id:string,
        @Request() req : AuthRequest
    ){
        return this.menuService.deleteItem(id , req.user.sub)
    }

}