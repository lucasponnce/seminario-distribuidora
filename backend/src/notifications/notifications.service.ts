import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';
import { WhatsappService } from '../whatsapp/whatsapp.service';
import { Rol } from '../generated/prisma/client';
import { obtenerStockDisponiblePorProducto } from '../stock/stock-disponible.util';

/** Cantidad máxima de items por bloque (placeholders {{3}}..{{10}} de la plantilla). */
const ITEMS_POR_BLOQUE = 8;
/** Cantidad total de parámetros que espera la plantilla ({{1}} parte, {{2}} total, {{3}}..{{10}} items). */
const PARAMS_POR_MENSAJE = 10;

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
   * Los productos y los lotes se envían en bloques de hasta ITEMS_POR_BLOQUE
   * items (8), uno por placeholder de la plantilla aprobada en Meta.
   */
  async enviarDigestWhatsapp(productIds?: number[], loteIds?: number[]) {
    const { productos, lotes } = await this.obtenerAlertas(productIds, loteIds);

    if (productos.length === 0 && lotes.length === 0) {
      this.logger.log('Sin alertas para enviar por WhatsApp');
      return { destinatarios: 0, productos: 0, lotes: 0, mensajesProductos: 0, mensajesLotes: 0 };
    }

    const lineasProductos = productos.map(
      (p) =>
        `🔹 ${p.descripcion ?? p.codigoInterno} (${p.codigoInterno}) — Disponible: ${p.stockDisponible} (mín. ${p.stockMinimo})`,
    );
    const bloquesProductos = this.chunkPorCantidad(lineasProductos, ITEMS_POR_BLOQUE);

    const lineasLotes = lotes.map(
      (l) =>
        `🔹 ${l.producto.descripcion ?? l.producto.codigoInterno} (${l.producto.codigoInterno}) — Lote ${l.numeroLote} — Vence: ${l.fechaVencimiento.toLocaleDateString('es-AR')}`,
    );
    const bloquesLotes = this.chunkPorCantidad(lineasLotes, ITEMS_POR_BLOQUE);

    this.logger.log(
      `Digest WhatsApp: ${productos.length} producto(s) en ${bloquesProductos.length} bloque(s), ${lotes.length} lote(s) en ${bloquesLotes.length} bloque(s)`,
    );

    const encargados = await this.obtenerEncargados();

    let mensajesProductos = 0;
    let mensajesLotes = 0;

    for (const enc of encargados) {
      if (bloquesProductos.length > 0 && enc.telefono) {
        const total = bloquesProductos.length;
        for (let i = 0; i < total; i++) {
          const params = this.armarParams(i + 1, total, bloquesProductos[i]);
          try {
            await this.whatsapp.enviarPlantilla(enc.telefono, {
              name: 'alerta_stock_minimo',
              languageCode: 'es_AR',
              variables: params,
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
        const total = bloquesLotes.length;
        for (let i = 0; i < total; i++) {
          const params = this.armarParams(i + 1, total, bloquesLotes[i]);
          try {
            await this.whatsapp.enviarPlantilla(enc.telefono, {
              name: 'lotes_vencimiento',
              languageCode: 'es_AR',
              variables: params,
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
   * Arma el array de parámetros para un bloque: parte, total y hasta
   * ITEMS_POR_BLOQUE items, rellenando con '—' las posiciones vacías.
   */
  private armarParams(parte: number, total: number, items: string[]): string[] {
    const params: string[] = [String(parte), String(total), ...items];
    while (params.length < PARAMS_POR_MENSAJE) {
      params.push('—');
    }
    return params.slice(0, PARAMS_POR_MENSAJE);
  }

  /** Agrupa items en bloques de `tam` elementos. */
  private chunkPorCantidad(items: string[], tam: number): string[][] {
    const bloques: string[][] = [];
    for (let i = 0; i < items.length; i += tam) {
      bloques.push(items.slice(i, i + tam));
    }
    return bloques;
  }

  private async obtenerAlertas(productIds?: number[], loteIds?: number[]) {
    const hoy = new Date();
    const limite = new Date(hoy);
    limite.setDate(limite.getDate() + 7);

    const productosActivos = await this.prisma.producto.findMany({
      where: {
        activo: true,
        ...(productIds?.length ? { idProducto: { in: productIds } } : {}),
      },
      select: {
        idProducto: true,
        codigoInterno: true,
        descripcion: true,
        stockActual: true,
        stockMinimo: true,
      },
    });

    const disponibles = await obtenerStockDisponiblePorProducto(
      this.prisma,
      productosActivos.map((p) => p.idProducto),
    );

    const productos = productosActivos
      .map((p) => ({
        ...p,
        stockDisponible: disponibles.get(p.idProducto) ?? 0,
      }))
      .filter((p) => p.stockDisponible <= p.stockMinimo);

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
