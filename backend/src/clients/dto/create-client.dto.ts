import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';
import { CondicionIva } from 'src/generated/prisma/enums';

export class CreateClientDto {
    @IsString()
    @IsNotEmpty()
    razonSocial!: string;

    @IsString()
    @IsNotEmpty()
    @Length(11, 11)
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

    @IsOptional()
    @IsString()
    localidad?: string;

    @IsOptional()
    @IsString()
    provincia?: string;

    @IsEnum(CondicionIva)
    @IsNotEmpty()
    condicionIva!: CondicionIva;
}