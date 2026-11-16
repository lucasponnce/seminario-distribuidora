import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { Rol } from '../generated/prisma/client';

/** Tamaño máximo (en caracteres) de un bloque de detalle enviado como parámetro de plantilla. */
const MAX_BLOQUE_CHARS = 900;

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly whatsapp: WhatsappService,
  ) {}

  /** Barrido diario a las 08:00 (hora Argentina): solo WhatsApp a Encargados de Stock. */
  @Cron('0 8 * * *', { timeZone: 'America/Argentina/Buenos_Aires' })
  async handleDailyAlerts() {
    this.logger.log('Ejecutando barrido diario de alertas (WhatsApp)');
    await this.enviarDigestWhatsapp();
  }

  /**
   * Calcula el estado actual de alertas y notifica por WhatsApp a los Encargados
   * de Stock. Puede llamarse desde el cron o manualmente.
   *
   * Los productos y los lotes se envían en bloques (chunking) para no superar
   * el límite de ~1024 caracteres por parámetro de plantilla de Meta.
   */
  async enviarDigestWhatsapp(productIds?: number[], loteIds?: number[]) {
    const { productos, lotes } = await this.obtenerAlertas(productIds, loteIds);

    if (productos.length === 0 && lotes.length === 0) {
      this.logger.log('Sin alertas para enviar por WhatsApp');
      return { destinatarios: 0, productos: 0, lotes: 0, mensajesProductos: 0, mensajesLotes: 0 };
    }

    const lineasProductos = productos.map(
      (p) =>
        `- ${p.descripcion ?? p.codigoInterno} (${p.codigoInterno}): stock ${p.stockActual}, mínimo ${p.stockMinimo}`,
    );
    const bloquesProductos = this.chunkearLineas(lineasProductos);

    const lineasLotes = lotes.map(
      (l) =>
        `- ${l.producto.descripcion ?? l.producto.codigoInterno} (${l.producto.codigoInterno}) lote ${l.numeroLote}: vence ${l.fechaVencimiento.toLocaleDateString('es-AR')}`,
    );
    const bloquesLotes = this.chunkearLineas(lineasLotes);

    this.logger.log(
      `Digest WhatsApp: ${productos.length} producto(s) en ${bloquesProductos.length} bloque(s), ${lotes.length} lote(s) en ${bloquesLotes.length} bloque(s)`,
    );

    const encargados = await this.obtenerEncargados();

    let mensajesProductos = 0;
    let mensajesLotes = 0;

    for (const enc of encargados) {
      if (bloquesProductos.length > 0 && enc.telefono) {
        for (const bloque of bloquesProductos) {
          try {
            await this.whatsapp.enviarPlantilla(enc.telefono, {
              name: 'alerta_stock_minimo',
              languageCode: 'es_AR',
              variables: [bloque],
            });
            mensajesProductos++;
          } catch (err) {
            this.logger.error(
              `Error enviando alerta_stock_minimo a ${enc.nombre} (${enc.telefono}): ${err}`,
            );
          }
        }
      }

      if (bloquesLotes.length > 0 && enc.telefono) {
        for (const bloque of bloquesLotes) {
          try {
            await this.whatsapp.enviarPlantilla(enc.telefono, {
              name: 'lotes_vencimiento',
              languageCode: 'es_AR',
              variables: [bloque],
            });
            mensajesLotes++;
          } catch (err) {
            this.logger.error(
              `Error enviando lotes_vencimiento a ${enc.nombre} (${enc.telefono}): ${err}`,
            );
          }
        }
      }
    }

    return {
      destinatarios: encargados.length,
      productos: productos.length,
      lotes: lotes.length,
      mensajesProductos,
      mensajesLotes,
    };
  }

  /**
   * Agrupa líneas de texto en bloques cuyo largo no supere `max` caracteres.
   * Si una sola línea supera `max`, se empuja sola (Meta la rechazará, pero es
   * un caso extremo de descripción muy larga).
   */
  private chunkearLineas(lineas: string[], max = MAX_BLOQUE_CHARS): string[] {
    const bloques: string[] = [];
    let actual = '';
    for (const linea of lineas) {
      const sep = actual ? '; ' : '';
      if (actual && actual.length + sep.length + linea.length > max) {
        bloques.push(actual);
        actual = linea;
      } else {
        actual = actual ? `${actual}; ${linea}` : linea;
      }
    }
    if (actual) bloques.push(actual);
    return bloques;
  }

  private async obtenerAlertas(productIds?: number[], loteIds?: number[]) {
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

    return { productos, lotes };
  }

  private async obtenerEncargados() {
    return this.prisma.usuario.findMany({
      where: { rol: Rol.ENCARGADO_STOCK, activo: true },
      select: { email: true, telefono: true, nombre: true },
    });
  }
}
//hasta aca llega lo correspondiente a whatsapp.