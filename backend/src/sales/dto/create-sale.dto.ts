import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  ValidateNested,
} from 'class-validator';
import { TipoComprobante } from '../../generated/prisma/client';
import { CreateSaleDetailDto } from './create-sale-detail.dto';

export class CreateSaleDto {
  @IsInt()
  @IsNotEmpty()
  idCliente!: number;

  @IsEnum(TipoComprobante)
  @IsNotEmpty()
  tipoComprobante!: TipoComprobante;

  @IsOptional()
  @IsDateString()
  fechaHora?: string;

  @ValidateNested({ each: true })
  @Type(() => CreateSaleDetailDto)
  @ArrayMinSize(1)
  @IsNotEmpty()
  detalles!: CreateSaleDetailDto[];

  // No va numeroComprobante (se autogenera), ni subtotal, total o estado:
  // se calculan en el backend y la whitelist rechaza si se envían.
}
