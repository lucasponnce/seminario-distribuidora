import { Type } from 'class-transformer';
import { IsISO8601, IsOptional } from 'class-validator';

// Query params para los reportes por período.
// Los campos son opcionales; si faltan, el service usa los últimos 30 días.
export class FindReportesDto {
  @IsOptional()
  @IsISO8601()
  desde?: string;

  @IsOptional()
  @IsISO8601()
  hasta?: string;
}