import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { TipoComprobanteCompra } from '../../generated/prisma/client';
import { CreatePurchaseDetailDto } from './create-purchase-detail.dto';

export class CreatePurchaseDto {
    @IsInt()
    @IsNotEmpty()
    idProveedor!: number;

    @IsOptional()
    @IsString()
    @MaxLength(20)
    numeroComprobante?: string;

    @IsOptional()
    @IsDateString()
    fechaHora?: string;

    @IsEnum(TipoComprobanteCompra)
    @IsNotEmpty()
    tipoComprobante!: TipoComprobanteCompra;

    @ValidateNested({ each: true })
    @Type(() => CreatePurchaseDetailDto)
    @ArrayMinSize(1)
    @IsNotEmpty()
    detalles!: CreatePurchaseDetailDto[];

    // No va subtotal, total ni estado, eso se calcula directamente en el back
    // Si se manda, dará error 400 por la whitelist
}