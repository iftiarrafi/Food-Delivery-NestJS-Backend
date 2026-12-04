import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { JwtPayload } from "../../types/index.js";
import { Request } from "express";




@Injectable()
export class JwtAuthGuard implements CanActivate{
    constructor(
        private jwtService :JwtService
    ){}

    canActivate(context: ExecutionContext): boolean{
        const request = context.switchToHttp().getRequest<Request & {user:JwtPayload}>()

        const authHeader = request.headers.authorization

        if(!authHeader) throw new UnauthorizedException('No Header Provided')

        const token = authHeader.split(' ')[1]

        if(!token) throw new UnauthorizedException('No token in the header')

        try {
            const payload = this.jwtService.verify<JwtPayload>(token)
            request.user = payload
            return true
        } catch (error) {
            throw new UnauthorizedException('Invalid or expired token');
        }

    }
}