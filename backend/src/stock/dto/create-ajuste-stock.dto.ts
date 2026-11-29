import {
  IsInt,
  IsNotEmpty,
  IsString,
  Matches,
  MaxLength,
  NotEquals,
} from 'class-validator';

export class CreateAjusteStockDto {
  @IsInt()
  @IsNotEmpty()
  idProducto!: number;

  @IsInt()
  @IsNotEmpty()
  idLote!: number;

  // Delta firmado: positivo ingresa stock, negativo lo egresa (RN-11)
  @IsInt()
  @NotEquals(0)
  @IsNotEmpty()
  cantidad!: number;

  // Obligatorio (RN-05): no acepta faltante, vacío ni sólo espacios
  @IsString()
  @IsNotEmpty()
  @Matches(/\S/, { message: 'El motivo del ajuste es obligatorio.' })
  @MaxLength(300)
  motivo!: string;
}
