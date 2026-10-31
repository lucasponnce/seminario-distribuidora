import {
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { EstadoDevolucion } from '../../generated/prisma/client';

export class ReviewReturnDto {
  // RN-08: desde PENDIENTE sólo se puede pasar a ACEPTADA o RECHAZADA
  @IsIn([EstadoDevolucion.ACEPTADA, EstadoDevolucion.RECHAZADA], {
    message: 'El resultado de la revisión debe ser ACEPTADA o RECHAZADA.',
  })
  estado!: EstadoDevolucion;

  // Obligatorio cuando se rechaza (se valida en el servicio)
  @IsOptional()
  @IsString()
  @Matches(/\S/, { message: 'Las observaciones no pueden estar vacías.' })
  @MaxLength(300)
  observaciones?: string;
}
