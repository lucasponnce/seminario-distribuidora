import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsInt,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateReturnDetailDto } from './create-return-detail.dto';

export class CreateReturnDto {
  @IsInt()
  @Min(1)
  idVenta!: number;

  // RF-31: la devolución siempre indica el motivo
  @IsString()
  @Matches(/\S/, { message: 'El motivo de la devolución es obligatorio.' })
  @MaxLength(300)
  motivo!: string;

  @ValidateNested({ each: true })
  @Type(() => CreateReturnDetailDto)
  @ArrayMinSize(1)
  detalles!: CreateReturnDetailDto[];
}
