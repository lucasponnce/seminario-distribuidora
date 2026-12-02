import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { EstadoVenta, Prisma, TipoComprobante, TipoMovimientoStock } from '../generated/prisma/client';
import { corteVencimiento } from '../stock/stock-disponible.util';

const INCLUIR_VENTA_COMPLETA = {
  cliente: true,
  usuario: { select: { idUsuario: true, nombre: true, apellido: true, username: true, rol: true } },
  detalles: { include: { producto: true, detallesVentaLote: { include: { lote: true } } } },
} as const;

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSaleDto, usuario: AuthenticatedUser) {
    const lineas = dto.detalles.map((d) => ({
      idProducto: d.idProducto,
      cantidad: d.cantidad,
      precioUnitarioHistorico: new Prisma.Decimal(d.precioUnitario),
      subtotalLinea: new Prisma.Decimal(d.precioUnitario).mul(d.cantidad),
    }));
    
    const subtotal = lineas.reduce((total, linea) => total.plus(linea.subtotalLinea), new Prisma.Decimal(0));
    const numeroComprobante = await this.generarNumeroComprobante(dto.tipoComprobante);

    return this.prisma.venta.create({
      data: {
        idCliente: dto.idCliente,
        idUsuario: usuario.idUsuario,
        numeroComprobante,
        fechaHora: dto.fechaHora ? new Date(dto.fechaHora) : new Date(),
        tipoComprobante: dto.tipoComprobante,
        subtotal,
        total: subtotal,
        detalles: { create: lineas },
      },
      include: INCLUIR_VENTA_COMPLETA,
    });
  }

  async findAll() {
    return this.prisma.venta.findMany({
      include: INCLUIR_VENTA_COMPLETA,
      orderBy: { fechaHora: 'desc' },
    });
  }

  async findOne(idVenta: number) {
    const venta = await this.prisma.venta.findUnique({ where: { idVenta }, include: INCLUIR_VENTA_COMPLETA });
    if (!venta) throw new NotFoundException(`Venta ${idVenta} no encontrada`);
    return venta;
  }

  async confirmar(idVenta: number, usuario: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      const venta = await tx.venta.findUnique({
        where: { idVenta },
        include: { detalles: true, cliente: true },
      });

      if (!venta || venta.estado !== EstadoVenta.PENDIENTE) {
        throw new ConflictException('La venta no existe o ya no está pendiente.');
      }
      if (!venta.cliente.activo) throw new ConflictException('El cliente está inactivo.');

      const fechaActual = new Date();

      for (const linea of venta.detalles) {
        const producto = await tx.producto.findUnique({ where: { idProducto: linea.idProducto } });
        if (!producto || !producto.activo || producto.stockActual < linea.cantidad) {
          throw new ConflictException(`Stock insuficiente o producto inactivo: ${producto?.descripcion}`);
        }

        // FEFO: Buscar lotes vigentes ordenados por vencimiento.
        // Un lote que vence hoy ya se considera vencido (RN-07).
        const lotes = await tx.lote.findMany({
          where: { idProducto: linea.idProducto, activo: true, cantidad: { gt: 0 }, fechaVencimiento: { gt: corteVencimiento(fechaActual) } },
          orderBy: [{ fechaVencimiento: 'asc' }, { idLote: 'asc' }],
        });

        let restante = linea.cantidad;
        let stockAnterior = producto.stockActual;

        // Descontar iterativamente de los lotes
        for (const lote of lotes) {
          if (restante === 0) break;
          const descontar = Math.min(restante, lote.cantidad);
          restante -= descontar;

          await tx.detalleVentaLote.create({
            data: { idDetalleVenta: linea.idDetalle, idLote: lote.idLote, cantidad: descontar },
          });

          // Usamos decrement nativo de Prisma en vez de calcularlo a mano
          await tx.lote.update({
            where: { idLote: lote.idLote },
            data: { cantidad: { decrement: descontar } },
          });

          const stockNuevo = stockAnterior - descontar;
          await tx.movimientoStock.create({
            data: {
              idProducto: linea.idProducto, idUsuario: usuario.idUsuario, idLote: lote.idLote,
              tipoOperacion: TipoMovimientoStock.VENTA, cantidad: -descontar,
              stockAnterior, stockNuevo, motivo: `Venta #${idVenta}`, referenciaId: idVenta,
            },
          });
          stockAnterior = stockNuevo;
        }

        if (restante > 0) {
          throw new ConflictException(`Stock en lotes vigentes insuficiente para ${producto.descripcion}.`);
        }

        // Actualizar stock general del producto usando decrement atómico
        await tx.producto.update({
          where: { idProducto: linea.idProducto },
          data: { stockActual: { decrement: linea.cantidad }, fechaUltimaActualizacion: new Date() },
        });
      }

      return tx.venta.update({
        where: { idVenta },
        data: { estado: EstadoVenta.CONFIRMADA },
        include: INCLUIR_VENTA_COMPLETA,
      });
    });
  }

  async cancelar(idVenta: number) {
    const venta = await this.prisma.venta.findUnique({ where: { idVenta } });
    if (venta?.estado !== EstadoVenta.PENDIENTE) throw new ConflictException('Solo se pueden cancelar ventas pendientes.');
    
    return this.prisma.venta.update({
      where: { idVenta },
      data: { estado: EstadoVenta.CANCELADA },
      include: INCLUIR_VENTA_COMPLETA,
    });
  }

  async entregar(idVenta: number) {
    const venta = await this.prisma.venta.findUnique({ where: { idVenta } });
    if (venta?.estado !== EstadoVenta.CONFIRMADA) throw new ConflictException('Solo ventas confirmadas se pueden entregar.');
    
    return this.prisma.venta.update({
      where: { idVenta },
      data: { estado: EstadoVenta.ENTREGADA },
      include: INCLUIR_VENTA_COMPLETA,
    });
  }

  private async generarNumeroComprobante(tipoComprobante: TipoComprobante): Promise<string> {
    const ultima = await this.prisma.venta.findFirst({
      where: { tipoComprobante },
      orderBy: { numeroComprobante: 'desc' },
    });

    const prefijos: Record<TipoComprobante, string> = { FACTURA_A: 'FCA', FACTURA_B: 'FCB', REMITO: 'RTO' };
    const numero = ultima ? Number.parseInt(ultima.numeroComprobante.split('-').pop() ?? '0', 10) + 1 : 1;
    
    return `${prefijos[tipoComprobante]}-0001-${String(numero).padStart(8, '0')}`;
  }
}