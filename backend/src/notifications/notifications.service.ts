import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { Rol } from '../generated/prisma/client';

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
    private readonly whatsapp: WhatsappService,
  ) {}

  /** Barrido diario a las 08:00 (hora Argentina). */
  @Cron('0 8 * * *', { timeZone: 'America/Argentina/Buenos_Aires' })
  async handleDailyAlerts() {
    this.logger.log('Ejecutando barrido diario de alertas (email + WhatsApp)');
    await this.enviarDigestDiario();
  }

  /**
   * Calcula el estado actual de alertas y notifica a todos los Encargados de
   * Stock activos. Puede llamarse desde el cron o manualmente.
   */
  async enviarDigestDiario(productIds?: number[], loteIds?: number[]) {
    const hoy = new Date();
    const limite = new Date(hoy);
    limite.setDate(limite.getDate() + 7);

    const productos = await this.prisma.producto.findMany({
      where: {
        activo: true,
        ...(productIds?.length ? { idProducto: { in: productIds } } : {}),
        stockActual: { lte: this.prisma.producto.fields.stockMinimo },
      },
      select: {
        codigoInterno: true,
        descripcion: true,
        stockActual: true,
        stockMinimo: true,
      },
    });

    const lotes = await this.prisma.lote.findMany({
      where: {
        activo: true,
        cantidad: { gt: 0 },
        fechaVencimiento: { lte: limite },
        ...(loteIds?.length ? { idLote: { in: loteIds } } : {}),
      },
      include: {
        producto: { select: { codigoInterno: true, descripcion: true } },
      },
    });

    if (productos.length === 0 && lotes.length === 0) {
      this.logger.log('Sin alertas para enviar');
      return { destinatarios: 0, productos: 0, lotes: 0 };
    }

    const encargados = await this.prisma.usuario.findMany({
      where: { rol: Rol.ENCARGADO_STOCK, activo: true },
      select: { email: true, telefono: true, nombre: true },
    });

    for (const enc of encargados) {
      try {
        if (productos.length > 0) {
          await this.mail.sendStockMinimoEmail(enc.email, productos);

          if (enc.telefono) {
            const detalle = productos
              .map(
                (p) =>
                  `- ${p.descripcion ?? p.codigoInterno} (${p.codigoInterno}): stock ${p.stockActual}, mínimo ${p.stockMinimo}`,
              )
              .join('\n');
            await this.whatsapp.enviarPlantilla(enc.telefono, {
              name: 'stock_minimo',
              languageCode: 'es_AR',
              variables: [detalle],
            });
          }
        }

        if (lotes.length > 0) {
          await this.mail.sendVencimientoProximoEmail(
            enc.email,
            lotes.map((l) => ({
              numeroLote: l.numeroLote,
              descripcion: l.producto.descripcion,
              codigoInterno: l.producto.codigoInterno,
              fechaVencimiento: l.fechaVencimiento,
            })),
          );

          if (enc.telefono) {
            const detalle = lotes
              .map(
                (l) =>
                  `- ${l.producto.descripcion ?? l.producto.codigoInterno} (${l.producto.codigoInterno}) lote ${l.numeroLote}: vence ${l.fechaVencimiento.toLocaleDateString('es-AR')}`,
              )
              .join('\n');
            await this.whatsapp.enviarPlantilla(enc.telefono, {
              name: 'alerta_vencimiento_lote',
              languageCode: 'es_AR',
              variables: [detalle],
            });
          }
        }
      } catch (err) {
        this.logger.error(
          `Error notificando a ${enc.nombre} (${enc.email}, ${enc.telefono}): ${err}`,
        );
      }
    }

    return {
      destinatarios: encargados.length,
      productos: productos.length,
      lotes: lotes.length,
    };
  }
}
