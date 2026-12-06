import { IsArray, IsString, IsUUID, ValidateNested } from "class-validator";
import { OrderItemDto } from "./order-item.dto.js";
import { Type } from "class-transformer";


export class CreateOrderDto {

    @IsUUID()
    restaurantId!:string

    @IsString()
    deliveryAddress!:string

    @IsArray()
    @ValidateNested({each:true})
    @Type(() => OrderItemDto) // transforming every item to OrderItemDto type
    items!:OrderItemDto[]
}