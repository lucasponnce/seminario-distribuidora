import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';
import { CondicionIvaProveedor } from 'src/generated/prisma/enums';

export class CreateProviderDto {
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

    @IsEnum(CondicionIvaProveedor)
    @IsNotEmpty()
    condicionIva!: CondicionIvaProveedor;
}
