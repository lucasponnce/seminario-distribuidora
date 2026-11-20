import { Type } from 'class-transformer';
import {
  IsInt,
  IsISO8601,
  IsOptional,
  Max,
  Min,
} from 'class-validator';

// Query params para el historial de precios (RF-38 / RN-06).
// Los numéricos se convierten con @Type porque el ValidationPipe global
// no tiene `transform: true`; el pipe del método devuelve la instancia.
export class FindHistorialPreciosDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idProducto?: number;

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