import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { Rol } from '../../generated/prisma/client';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  nombre!: string;

  @IsString()
  @IsNotEmpty()
  apellido!: string;

  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsNotEmpty()
  username!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  @MinLength(8)
  password!: string;

  @IsEnum(Rol)
  @IsNotEmpty()
  rol!: Rol;

  @ValidateIf((o) => o.rol === Rol.ENCARGADO_STOCK)
  @IsNotEmpty({ message: 'El teléfono es obligatorio para el Encargado de Stock.' })
  @IsString()
  @MaxLength(20)
  @Matches(/^\+?[\d\s\-()]{8,20}$/, {
    message:
      'El teléfono solo puede contener números, espacios, guiones, paréntesis y el prefijo +',
  })
  telefono?: string;
}
