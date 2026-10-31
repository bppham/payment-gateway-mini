import { IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString } from "class-validator";

export class CreateOrderDTO {

    @IsString()
    @IsNotEmpty()
    userId: string;

    @IsNumber()
    @IsNotEmpty()
    @IsPositive()
    amount: number;

    @IsString()
    @IsOptional()
    currency: string = 'VND';

    @IsString()
    @IsOptional()
    description: string;

}