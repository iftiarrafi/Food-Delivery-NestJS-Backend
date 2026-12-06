import { IsEnum } from "class-validator";
import { OrderStatus } from "../../types/index.js";


export class UpdateStatusDto {

    @IsEnum(OrderStatus)
    status!:OrderStatus
}
