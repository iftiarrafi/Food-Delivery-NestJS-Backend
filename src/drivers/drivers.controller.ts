import { Body, Controller, Get, Patch, Request, UseGuards } from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { JwtPayload, UserRole } from '../types/index.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { DriversService } from './drivers.service.js';
import { UpdateAvailabilityDto } from './dto/update-availability.dto.js';

type AuthRequest = ExpressRequest & { user: JwtPayload };

@Controller('drivers')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.DRIVER)
export class DriversController {
    constructor(private driversService: DriversService) {}

    @Patch('availability')
    setAvailability(@Request() req: AuthRequest, @Body() dto: UpdateAvailabilityDto) {
        return this.driversService.setAvailability(req.user.sub, dto.isActive);
    }

    @Get('deliveries')
    getDeliveries(@Request() req: AuthRequest) {
        return this.driversService.getDeliveries(req.user.sub);
    }
}
