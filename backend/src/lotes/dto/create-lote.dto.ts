import {
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsString,
  Min,
} from 'class-validator';

export class CreateLoteDto {
  @IsInt()
  @IsNotEmpty()
  idProducto!: number;

  @IsString()
  @IsNotEmpty()
  numeroLote!: string;

  @IsInt()
  @Min(0)
  @IsNotEmpty()
  cantidad!: number;

  @IsDateString()
  @IsNotEmpty()
  fechaVencimiento!: string;
}