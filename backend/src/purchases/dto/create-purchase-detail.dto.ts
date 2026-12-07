import { IsDateString, IsInt, IsNotEmpty, IsNumber, IsString, MaxLength, Min } from 'class-validator';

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

    // La compra define en qué lote entra la mercadería (RN-10 / RN-13 / RN-14)
    @IsString()
    @IsNotEmpty()
    @MaxLength(50)
    numeroLote!: string;

    @IsDateString()
    @IsNotEmpty()
    fechaVencimiento!: string;
}
