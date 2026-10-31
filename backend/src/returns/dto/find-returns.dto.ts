import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, Min } from 'class-validator';
import { EstadoDevolucion } from '../../generated/prisma/client';

export class FindReturnsDto {
  @IsOptional()
  @IsEnum(EstadoDevolucion)
  estado?: EstadoDevolucion;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  idVenta?: number;
}
