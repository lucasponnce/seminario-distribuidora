import { PartialType } from '@nestjs/mapped-types';
import { IsBoolean, IsOptional } from 'class-validator';
import { CreateLoteDto } from './create-lote.dto';

export class UpdateLoteDto extends PartialType(CreateLoteDto) {
  @IsOptional()
  @IsBoolean()
  activo?: boolean;
}