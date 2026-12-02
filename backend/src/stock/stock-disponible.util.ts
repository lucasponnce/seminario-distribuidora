import { PrismaClient } from '../generated/prisma/client';

type LoteClient = Pick<PrismaClient, 'lote'>;

/**
 * RN-07: un lote que vence hoy ya se considera vencido. El vencimiento se
 * guarda como fecha (medianoche UTC), así que el corte es la medianoche UTC
 * del día de hoy según la zona horaria del servidor (America/Argentina/Buenos_Aires).
 */
export function corteVencimiento(fecha: Date = new Date()): Date {
  return new Date(
    Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate()),
  );
}

/**
 * RN-15: stock disponible = suma de las cantidades de los lotes activos que
 * todavía no vencieron. `stockActual` sigue representando el stock total
 * (incluye lotes vencidos).
 */
export async function obtenerStockDisponiblePorProducto(
  prisma: LoteClient,
  idProductos?: number[],
): Promise<Map<number, number>> {
  if (idProductos && idProductos.length === 0) {
    return new Map();
  }

  const grupos = await prisma.lote.groupBy({
    by: ['idProducto'],
    where: {
      activo: true,
      fechaVencimiento: { gt: corteVencimiento() },
      ...(idProductos?.length ? { idProducto: { in: idProductos } } : {}),
    },
    _sum: { cantidad: true },
  });

  return new Map(
    grupos.map((grupo) => [grupo.idProducto, grupo._sum.cantidad ?? 0]),
  );
}

export async function calcularStockDisponible(
  prisma: LoteClient,
  idProducto: number,
): Promise<number> {
  const agregado = await prisma.lote.aggregate({
    where: {
      idProducto,
      activo: true,
      fechaVencimiento: { gt: corteVencimiento() },
    },
    _sum: { cantidad: true },
  });

  return agregado._sum.cantidad ?? 0;
}
