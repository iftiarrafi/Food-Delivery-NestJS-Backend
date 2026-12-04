import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.Module.js";
import { RestaurantController } from "./restaurants.controller.js";
import { RestaurantService } from "./restaurants.service.js";



@Module({
    imports:[
        AuthModule
    ],
    controllers:[RestaurantController],
    providers:[RestaurantService]
})

export class RestaurantModule{}