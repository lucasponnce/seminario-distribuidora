import { IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, Min } from 'class-validator';

export class CreateProductDto {
    @IsInt()
    @IsNotEmpty()
    idCategoria!: number;

    @IsString()
    @IsNotEmpty()
    codigoInterno!: string;

    @IsOptional()
    @IsString()
    codigoBarras?: string;

    @IsString()
    @IsNotEmpty()
    descripcion!: string;

    @IsOptional()
    @IsString()
    unidadMedida?: string;

    @IsNumber()
    @Min(0)
    precioCosto!: number;

    @IsNumber()
    @Min(0)
    precioVenta!: number;

    @IsNumber()
    @Min(0)
    precioVentaMayorista!: number;

    @IsInt()
    @Min(0)
    stockMinimo!: number;

    @IsOptional()
    @IsInt()
    @Min(0)
    stockMaximo?: number;
}