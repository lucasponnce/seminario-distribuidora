import { IsInt, Min } from 'class-validator';

export class CreateReturnDetailDto {
  @IsInt()
  @Min(1)
  idProducto!: number;

  @IsInt()
  @Min(1)
  cantidad!: number;
}
