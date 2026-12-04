import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { ROLES_KEY } from "../decorators/roles.decorator.js";
import { Request } from "express";
import { JwtPayload, UserRole } from "../../types/index.js";


@Injectable()
export class RolesGuard implements CanActivate{
    constructor(
        private reflector : Reflector
    ){}

    canActivate(context: ExecutionContext): boolean{
        const requiredRoles = this.reflector.getAllAndOverride(
            ROLES_KEY,
            [context.getHandler() , context.getClass()]
        )
        if (!requiredRoles) return true

        const {user} = context.switchToHttp().getRequest<Request & {user: JwtPayload}>()

        return requiredRoles.includes(user.role as UserRole)
    }
}