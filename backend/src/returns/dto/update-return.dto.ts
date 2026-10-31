import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreateReturnDetailDto } from './create-return-detail.dto';

// Sólo se permite modificar el motivo y los productos/cantidades mientras
// la devolución está PENDIENTE. El estado se cambia por el endpoint de revisión.
export class UpdateReturnDto {
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: 'El motivo de la devolución es obligatorio.' })
  @MaxLength(300)
  motivo?: string;

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CreateReturnDetailDto)
  @ArrayMinSize(1)
  detalles?: CreateReturnDetailDto[];
}
