import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  passwordActual!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(72)
  @MinLength(8)
  passwordNueva!: string;
}
