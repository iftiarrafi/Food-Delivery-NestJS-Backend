import { IsIn, IsString } from 'class-validator'
import { UserRole } from "../../types/index.js"

export class RegisterDto{

    @IsString()
    firstName!:string

    @IsString()
    lastName!: string

    @IsString()
    email!: string


    @IsString()
    password!: string

    @IsString()
    @IsIn(['CUSTOMER' , 'RESTAURANT_OWNER' , 'DRIVER'])
    role!: UserRole
}