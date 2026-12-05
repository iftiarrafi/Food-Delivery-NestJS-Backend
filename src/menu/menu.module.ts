import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.Module.js";
import { MenuController } from "./menu.controller.js";
import { MenuService } from "./menu.services.js";

@Module({
    imports:[
        AuthModule
    ],
    controllers:[MenuController],
    providers:[MenuService]
})

export class MenuModule{}