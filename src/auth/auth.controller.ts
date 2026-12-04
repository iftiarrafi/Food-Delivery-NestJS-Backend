import { Body, Controller, Get, Post, Request, UseGuards } from "@nestjs/common";
import { AuthService } from "./auth.service.js";
import { RegisterDto } from "./dto/register.dto.js";
import { LoginDto } from "./dto/login.dto.js";
import { Request as ExpressRequest } from "express";
import { JwtPayload } from "../types/index.js";
import { JwtAuthGuard } from "./guards/jwt-auth.guard.js";


@Controller('auth')
export class AuthController {
    constructor(
        private authService : AuthService
    ){}

    @Post('register')
    register(@Body() dto : RegisterDto){
        return this.authService.register(dto)
    }

    @Post('login')
    login(@Body() dto : LoginDto){
        return this.authService.login(dto)
    }

    @Get('me')
    @UseGuards(JwtAuthGuard)
    me(@Request() req : ExpressRequest & {user:JwtPayload}){
        return req.user
    }
}