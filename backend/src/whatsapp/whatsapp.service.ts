import {
  BadGatewayException,
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';

interface MetaErrorResponse {
  error?: {
    message?: string;
    type?: string;
    code?: number;
  };
}

interface MetaSuccessResponse {
  messaging_product?: string;
  contacts?: { wa_id: string }[];
  messages?: { id: string }[];
}

export interface EnvioWhatsapp {
  messageId: string;
  destino: string;
}

export interface EnvioWhatsappPlantilla extends EnvioWhatsapp {
  template: string;
}

export interface PlantillaWhatsapp {
  /** Nombre exacto de la plantilla aprobada en el WABA (ej.: hello_world). */
  name: string;
  /** Código de idioma con el que se aprobó (ej.: en_US, es_AR). */
  languageCode: string;
  /** Variables del body, en el orden de los {{1}}, {{2}}... de la plantilla. */
  variables?: string[];
  /** Parámetros crudos del body/header/button; se omiten si la plantilla no tiene. */
  components?: Record<string, unknown>[];
}

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);
  private readonly token: string;
  private readonly phoneNumberId: string;
  private readonly apiVersion: string;

  constructor() {
    this.token = process.env.WHATSAPP_TOKEN ?? '';
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID ?? '';
    this.apiVersion = (process.env.WHATSAPP_API_VERSION ?? 'v26.0').replace(
      /^\/+|\/+$/g,
      '',
    );
  }

  /**
   * Envía un mensaje de texto libre por la WhatsApp Cloud API (Meta Graph).
   * Ojo: fuera de la ventana de 24 h el mensaje solo se entrega si el destino
   * es un número de prueba o si se usa un template aprobado.
   */
  async enviarTexto(to: string, mensaje: string): Promise<EnvioWhatsapp> {
    this.validarConfiguracion();
    const destino = this.normalizarTelefono(to);

    const messageId = await this.postMensaje(
      {
        messaging_product: 'whatsapp',
        to: destino,
        type: 'text',
        text: { preview_url: false, body: mensaje },
      },
      destino,
    );

    return { messageId, destino };
  }

  /**
   * Envía una plantilla aprobada en Meta. Es el único tipo de mensaje que se
   * puede entregar fuera de la ventana de 24 h.
   *
   * El nombre y el idioma deben coincidir exactamente con los de la plantilla
   * aprobada en el WABA; `components` solo se manda si la plantilla tiene
   * variables.
   */
  async enviarPlantilla(
    to: string,
    plantilla: PlantillaWhatsapp,
  ): Promise<EnvioWhatsappPlantilla> {
    this.validarConfiguracion();
    this.validarPlantilla(plantilla);
    const destino = this.normalizarTelefono(to);

    const template: Record<string, unknown> = {
      name: plantilla.name,
      language: { code: plantilla.languageCode },
    };

    if (plantilla.components && plantilla.components.length > 0) {
      template.components = plantilla.components;
    } else if (plantilla.variables && plantilla.variables.length > 0) {
      template.components = [
        {
          type: 'body',
          parameters: plantilla.variables.map((valor) => ({
            type: 'text',
            text: valor,
          })),
        },
      ];
    }

    const messageId = await this.postMensaje(
      {
        messaging_product: 'whatsapp',
        to: destino,
        type: 'template',
        template,
      },
      destino,
    );

    return { messageId, destino, template: plantilla.name };
  }

  private async postMensaje(
    payload: Record<string, unknown>,
    destino: string,
  ): Promise<string> {
    const url = `https://graph.facebook.com/${this.apiVersion}/${this.phoneNumberId}/messages`;

    let respuesta: Response;
    try {
      respuesta = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10_000),
      });
    } catch (error) {
      const motivo = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `No se pudo conectar con la API de WhatsApp (${destino}): ${motivo}`,
      );
      throw new BadGatewayException(
        `No se pudo conectar con la API de WhatsApp: ${motivo}`,
      );
    }

    const data = await this.parsearRespuesta(respuesta);

    if (!respuesta.ok) {
      const detalle =
        data?.error?.message ?? `la API respondió HTTP ${respuesta.status}`;
      this.logger.error(
        `Error de WhatsApp al enviar a ${destino} (HTTP ${respuesta.status}): ${JSON.stringify(data)}`,
      );
      throw new BadGatewayException(
        `No se pudo enviar el mensaje por WhatsApp: ${detalle}`,
      );
    }

    const messageId = data?.messages?.[0]?.id;
    if (!messageId) {
      this.logger.error(
        `WhatsApp no devolvió el id del mensaje para ${destino}: ${JSON.stringify(data)}`,
      );
      throw new BadGatewayException(
        'WhatsApp aceptó la petición pero no devolvió el id del mensaje',
      );
    }

    this.logger.log(`Mensaje de WhatsApp enviado a ${destino} (${messageId})`);
    return messageId;
  }

  private async parsearRespuesta(
    respuesta: Response,
  ): Promise<(MetaSuccessResponse & MetaErrorResponse) | null> {
    try {
      return (await respuesta.json()) as MetaSuccessResponse &
        MetaErrorResponse;
    } catch {
      return null;
    }
  }

  private validarConfiguracion(): void {
    if (!this.token || !this.phoneNumberId) {
      throw new BadGatewayException(
        'WhatsApp no está configurado: faltan WHATSAPP_TOKEN o WHATSAPP_PHONE_NUMBER_ID',
      );
    }
  }

  private validarPlantilla(plantilla: PlantillaWhatsapp): void {
    if (!plantilla.name?.trim()) {
      throw new BadRequestException(
        'La plantilla debe tener un nombre (ej.: hello_world)',
      );
    }
    if (!plantilla.languageCode?.trim()) {
      throw new BadRequestException(
        'La plantilla debe tener un código de idioma (ej.: en_US)',
      );
    }
  }

  /** Deja el número en el formato que espera Meta (solo dígitos, E.164). */
  private normalizarTelefono(to: string): string {
    const destino = to.replace(/\D/g, '');
    if (destino.length < 8 || destino.length > 15) {
      throw new BadRequestException(
        'El teléfono debe tener entre 8 y 15 dígitos en formato internacional (ej.: 5491122334455)',
      );
    }
    return destino;
  }
}
