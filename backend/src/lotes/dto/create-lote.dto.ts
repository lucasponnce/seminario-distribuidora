import { IsDateString, IsInt, IsNotEmpty, IsString } from 'class-validator';

export class CreateLoteDto {
  @IsInt()
  @IsNotEmpty()
  idProducto!: number;

  @IsString()
  @IsNotEmpty()
  numeroLote!: string;

  @IsDateString()
  @IsNotEmpty()
  fechaVencimiento!: string;
}