import {
  ArrayMaxSize,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class SendWhatsappDto {
  /**
   * Número destino. Acepta formato humano (+54 9 11 2233-4455); el service lo
   * normaliza a solo dígitos antes de llamar a la API de Meta.
   */
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?[\d\s\-()]{8,20}$/, {
    message:
      'El teléfono solo puede contener números, espacios, guiones, paréntesis y el prefijo +',
  })
  to!: string;

  /**
   * Nombre de la plantilla aprobada en Meta. Por defecto usa la plantilla de
   * ejemplo que trae todo WABA (`hello_world`).
   */
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(512)
  @Matches(/^[a-z0-9_]+$/, {
    message:
      'El nombre de la plantilla solo puede contener minúsculas, números y guion bajo',
  })
  template?: string;

  /**
   * Código de idioma con el que se aprobó la plantilla (ej.: en_US, es_AR).
   */
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @Matches(/^[a-z]{2,3}(?:_[A-Z0-9]{2,3})?$/, {
    message: 'El idioma debe tener el formato de Meta (ej.: en_US, es_AR)',
  })
  language?: string;

  /**
   * Variables de la plantilla, en el orden de los {{1}}, {{2}}... del body.
   * Se transforman a components[type=body] al enviar.
   */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10, {
    message: 'La plantilla no puede tener más de 10 variables',
  })
  @IsString({ each: true })
  @IsNotEmpty({ each: true })
  @MaxLength(1024, {
    each: true,
    message: 'Cada variable no puede superar los 1024 caracteres',
  })
  variables?: string[];
}
