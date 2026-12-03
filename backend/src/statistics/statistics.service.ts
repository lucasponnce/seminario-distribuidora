import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { EstadoVenta, Prisma } from '../generated/prisma/client';
import { QueryStatisticsDto } from './dto/statistics.dto';

const ESTADOS_FACTURABLES = [EstadoVenta.CONFIRMADA, EstadoVenta.ENTREGADA];

@Injectable()
export class StatisticsService {
  constructor(private readonly prisma: PrismaService) {}

  // 1. Productos más vendidos
  async topProductos(query: QueryStatisticsDto) {
    const limite = query.limit ?? 5;
    const filtroVenta = this.armarFiltroVenta(query);

    const grupos = await this.prisma.detalleVenta.groupBy({
      by: ['idProducto'],
      where: { venta: filtroVenta },
      _sum: { cantidad: true, subtotalLinea: true },
      orderBy: { _sum: { cantidad: 'desc' } },
      take: limite,
    });

    const idsProductos = grupos.map((g) => g.idProducto);
    const productos = await this.prisma.producto.findMany({
      where: { idProducto: { in: idsProductos } },
      select: { idProducto: true, codigoInterno: true, descripcion: true },
    });

    return grupos.map((g) => {
      const prod = productos.find((p) => p.idProducto === g.idProducto);
      return {
        idProducto: g.idProducto,
        codigoInterno: prod?.codigoInterno ?? null,
        descripcion: prod?.descripcion ?? `Producto #${g.idProducto}`,
        unidadesVendidas: g._sum.cantidad ?? 0,
        montoTotal: g._sum.subtotalLinea ?? new Prisma.Decimal(0),
      };
    });
  }

  // 2. Facturación por período
  async facturacionPorPeriodo(query: QueryStatisticsDto) {
    const filtroVenta = this.armarFiltroVenta(query);

    const ventas = await this.prisma.venta.findMany({
      where: filtroVenta,
      select: { fechaHora: true, total: true },
      orderBy: { fechaHora: 'asc' },
    });

    let totalGeneral = new Prisma.Decimal(0);
    const dias: Record<string, { fecha: string; cantidadVentas: number; totalFacturado: Prisma.Decimal }> = {};

    for (const venta of ventas) {
      const fecha = venta.fechaHora.toISOString().slice(0, 10);
      totalGeneral = totalGeneral.plus(venta.total);

      if (!dias[fecha]) {
        dias[fecha] = { fecha, cantidadVentas: 0, totalFacturado: new Prisma.Decimal(0) };
      }
      dias[fecha].cantidadVentas += 1;
      dias[fecha].totalFacturado = dias[fecha].totalFacturado.plus(venta.total);
    }

    return {
      totalGeneral,
      cantidadVentas: ventas.length,
      detallePorDia: Object.values(dias),
    };
  }

  // 3. Ranking de clientes
  async rankingClientes(query: QueryStatisticsDto) {
    const limite = query.limit ?? 5;
    const filtroVenta = this.armarFiltroVenta(query);

    const grupos = await this.prisma.venta.groupBy({
      by: ['idCliente'],
      where: filtroVenta,
      _sum: { total: true },
      _count: { idVenta: true },
      orderBy: { _sum: { total: 'desc' } },
      take: limite,
    });

    const idsClientes = grupos.map((g) => g.idCliente);
    const clientes = await this.prisma.cliente.findMany({
      where: { idCliente: { in: idsClientes } },
      select: { idCliente: true, razonSocial: true, cuit: true },
    });

    return grupos.map((g, index) => {
      const cli = clientes.find((c) => c.idCliente === g.idCliente);
      return {
        posicion: index + 1,
        idCliente: g.idCliente,
        razonSocial: cli?.razonSocial ?? `Cliente #${g.idCliente}`,
        cuit: cli?.cuit ?? null,
        cantidadCompras: g._count.idVenta,
        totalFacturado: g._sum.total ?? new Prisma.Decimal(0),
      };
    });
  }

  private armarFiltroVenta(query: QueryStatisticsDto): Prisma.VentaWhereInput {
    const filtro: Prisma.VentaWhereInput = {
      estado: { in: ESTADOS_FACTURABLES },
    };

    if (query.desde || query.hasta) {
      const hastaDate = query.hasta ? new Date(query.hasta) : undefined;
      if (hastaDate && query.hasta && query.hasta.length === 10) {
        hastaDate.setUTCHours(23, 59, 59, 999);
      }
      filtro.fechaHora = {
        ...(query.desde ? { gte: new Date(query.desde) } : {}),
        ...(hastaDate ? { lte: hastaDate } : {}),
      };
    }

    return filtro;
  }
}