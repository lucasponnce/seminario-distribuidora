import { IsInt, IsNotEmpty, IsNumber, Min } from 'class-validator';

export class CreatePurchaseDetailDto {
    @IsInt()
    @IsNotEmpty()
    idProducto!: number;

    @IsInt()
    @Min(1)
    @IsNotEmpty()
    cantidad!: number;

    @IsNumber({ maxDecimalPlaces: 2 })
    @Min(0)
    @IsNotEmpty()
    precioCosto!: number;
}