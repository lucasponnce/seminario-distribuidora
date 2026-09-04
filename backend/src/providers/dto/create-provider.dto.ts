import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  Matches,
} from 'class-validator';
import { CondicionIvaProveedor } from 'src/generated/prisma/enums';

export class CreateProviderDto {
  @IsString()
  @IsNotEmpty()
  razonSocial!: string;

  @IsString()
  @IsNotEmpty()
  @Length(11, 11)
  @Matches(/^\d{11}$/, {
    message: 'El CUIT debe contener solo números (11 dígitos)',
  })
  cuit!: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  telefono?: string;

  @IsOptional()
  @IsString()
  direccion?: string;

  @IsEnum(CondicionIvaProveedor)
  @IsNotEmpty()
  condicionIva!: CondicionIvaProveedor;
}
