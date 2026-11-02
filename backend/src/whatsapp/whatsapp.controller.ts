import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { WhatsappService } from './whatsapp.service';
import { SendWhatsappDto } from './dto/send-whatsapp.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard)
@Controller('whatsapp')
export class WhatsappController {
  constructor(private readonly whatsappService: WhatsappService) {}

  /**
   * Endpoint de prueba: envía una plantilla aprobada a un número puntual.
   * Por defecto usa `hello_world` (en_US), la plantilla de ejemplo de Meta,
   * que no tiene variables. El nombre y el idioma se pueden overridear por
   * body o por WHATSAPP_TEST_TEMPLATE / WHATSAPP_TEST_TEMPLATE_LANG.
   */
  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR)
  @Post('test')
  async enviarMensajeDePrueba(@Body() dto: SendWhatsappDto) {
    const template =
      dto.template ?? process.env.WHATSAPP_TEST_TEMPLATE ?? 'hello_world';
    const language =
      dto.language ?? process.env.WHATSAPP_TEST_TEMPLATE_LANG ?? 'en_US';

    const { messageId, destino } = await this.whatsappService.enviarPlantilla(
      dto.to,
      {
        name: template,
        languageCode: language,
        ...(dto.variables?.length ? { variables: dto.variables } : {}),
      },
    );

    return { ok: true, to: destino, messageId, template, language };
  }
}
