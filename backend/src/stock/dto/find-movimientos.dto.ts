import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsISO8601,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { TipoMovimientoStock } from '../../generated/prisma/client';

// Query params para el historial de movimientos (RF-25 / CU-40).
// Los numéricos se convierten con @Type porque el ValidationPipe global
// no tiene `transform: true`; el pipe del método devuelve la instancia.
export class FindMovimientosDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idProducto?: number;

  @IsOptional()
  @IsEnum(TipoMovimientoStock)
  tipo?: TipoMovimientoStock;

  // Rango de fechas en formato ISO 8601
  @IsOptional()
  @IsISO8601()
  desde?: string;

  @IsOptional()
  @IsISO8601()
  hasta?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number;
}
