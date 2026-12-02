import {
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

// CU-34: de un lote solo se puede modificar el número y el vencimiento.
// El producto queda fijo al momento del alta para no romper la consistencia
// entre stockActual y la suma de lotes activos (RN-10).
export class UpdateLoteDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  numeroLote?: string;

  @IsOptional()
  @IsDateString()
  @IsNotEmpty()
  fechaVencimiento?: string;

  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}
