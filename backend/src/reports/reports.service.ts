import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { StockService } from '../stock/stock.service';
import { FindReportesDto } from './dto/find-reportes.dto';
import { FindMovimientosDto } from '../stock/dto/find-movimientos.dto';
import { obtenerStockDisponiblePorProducto } from '../stock/stock-disponible.util';
import { EstadoCompra, EstadoVenta } from '../generated/prisma/client';

const VENTAS_FACTURABLES = [EstadoVenta.CONFIRMADA, EstadoVenta.ENTREGADA];

@Injectable()
export class ReportsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stockService: StockService,
  ) {}

  private resolverRango(dto: FindReportesDto) {
    const hasta = dto.hasta ? this.finDeDia(new Date(dto.hasta)) : new Date();
    const desde = dto.desde
      ? this.inicioDeDia(new Date(dto.desde))
      : new Date(hasta.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { desde, hasta };
  }

  private inicioDeDia(fecha: Date) {
    const d = new Date(fecha);
    d.setHours(0, 0, 0, 0);
    return d;
  }

  private finDeDia(fecha: Date) {
    const d = new Date(fecha);
    d.setHours(23, 59, 59, 999);
    return d;
  }

  private agruparPorDia<T extends { fechaHora: Date; total: number | string | { toString(): string } }>(
    items: T[],
  ) {
    const mapa = new Map<string, { fecha: string; cantidad: number; total: number }>();
    for (const item of items) {
      const fecha = item.fechaHora.toISOString().slice(0, 10);
      const actual = mapa.get(fecha) ?? { fecha, cantidad: 0, total: 0 };
      actual.cantidad += 1;
      actual.total += Number(item.total);
      mapa.set(fecha, actual);
    }
    return Array.from(mapa.values()).sort((a, b) => a.fecha.localeCompare(b.fecha));
  }

  async comprasPorPeriodo(dto: FindReportesDto) {
    const { desde, hasta } = this.resolverRango(dto);

    const compras = await this.prisma.compra.findMany({
      where: {
        fechaHora: { gte: desde, lte: hasta },
        estado: EstadoCompra.CONFIRMADA,
      },
      include: {
        proveedor: true,
        usuario: { select: { idUsuario: true, nombre: true, apellido: true, username: true, rol: true } },
        detalles: { include: { producto: true } },
      },
      orderBy: { fechaHora: 'asc' },
    });

    const totalMonto = compras.reduce((acc, c) => acc + Number(c.total), 0);

    return {
      desde: desde.toISOString(),
      hasta: hasta.toISOString(),
      totalOperaciones: compras.length,
      totalMonto,
      serie: this.agruparPorDia(compras),
      items: compras,
    };
  }

  async ventasPorPeriodo(dto: FindReportesDto) {
    const { desde, hasta } = this.resolverRango(dto);

    const ventas = await this.prisma.venta.findMany({
      where: {
        fechaHora: { gte: desde, lte: hasta },
        estado: { in: VENTAS_FACTURABLES },
      },
      include: {
        cliente: true,
        usuario: { select: { idUsuario: true, nombre: true, apellido: true, username: true, rol: true } },
        detalles: { include: { producto: true, detallesVentaLote: { include: { lote: true } } } },
      },
      orderBy: { fechaHora: 'asc' },
    });

    const totalMonto = ventas.reduce((acc, v) => acc + Number(v.total), 0);

    return {
      desde: desde.toISOString(),
      hasta: hasta.toISOString(),
      totalOperaciones: ventas.length,
      totalMonto,
      serie: this.agruparPorDia(ventas),
      items: ventas,
    };
  }

  async stockMinimo() {
    const productos = await this.prisma.producto.findMany({
      where: { activo: true },
      include: { categoria: true },
    });

    const disponibles = await obtenerStockDisponiblePorProducto(
      this.prisma,
      productos.map((p) => p.idProducto),
    );

    return productos
      .map((p) => {
        const stockDisponible = disponibles.get(p.idProducto) ?? 0;
        return {
          ...p,
          stockDisponible,
          faltante: p.stockMinimo - stockDisponible,
          sinStock: stockDisponible === 0,
        };
      })
      .filter((p) => p.stockDisponible <= p.stockMinimo)
      .sort(
        (a, b) =>
          a.stockDisponible - b.stockDisponible ||
          a.codigoInterno.localeCompare(b.codigoInterno),
      );
  }

  async stockSinStock() {
    const productos = await this.prisma.producto.findMany({
      where: { activo: true },
      include: { categoria: true },
      orderBy: [{ codigoInterno: 'asc' }],
    });

    const disponibles = await obtenerStockDisponiblePorProducto(
      this.prisma,
      productos.map((p) => p.idProducto),
    );

    return productos
      .map((p) => {
        const stockDisponible = disponibles.get(p.idProducto) ?? 0;
        return {
          ...p,
          stockDisponible,
          faltante: p.stockMinimo - stockDisponible,
          sinStock: true,
        };
      })
      .filter((p) => p.stockDisponible === 0);
  }

  stockMovimientos(dto: FindMovimientosDto) {
    return this.stockService.findMovimientos(dto);
  }
}