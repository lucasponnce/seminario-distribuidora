import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { CreateSaleDetailDto } from './dto/create-sale-detail.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import {
  EstadoVenta,
  Prisma,
  TipoComprobante,
  TipoMovimientoStock,
} from '../generated/prisma/client';
import type { DetalleVenta } from '../generated/prisma/client';

const INCLUIR_VENTA_COMPLETA = {
  cliente: true,
  usuario: {
    select: {
      idUsuario: true,
      nombre: true,
      apellido: true,
      username: true,
      rol: true,
    },
  },
  detalles: {
    include: {
      producto: true,
      detallesVentaLote: { include: { lote: true } },
    },
  },
} as const;

const MAX_INTENTOS_COMPROBANTE = 5;

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSaleDto, usuario: AuthenticatedUser) {
    const lineas = this.calcularLineasDeVenta(dto.detalles);
    const subtotal = this.calcularSubtotal(lineas);
    const fechaHora = dto.fechaHora ? new Date(dto.fechaHora) : new Date();

    // El número de comprobante es obligatorio y único: se autogenera de forma
    // correlativa y se reintenta ante una colisión por concurrencia.
    for (let intento = 1; intento <= MAX_INTENTOS_COMPROBANTE; intento++) {
      const numeroComprobante = await this.generarNumeroComprobante(
        dto.tipoComprobante,
      );

      try {
        return await this.prisma.venta.create({
          data: {
            idCliente: dto.idCliente,
            idUsuario: usuario.idUsuario,
            numeroComprobante,
            fechaHora,
            tipoComprobante: dto.tipoComprobante,
            subtotal,
            total: subtotal,
            detalles: { create: lineas },
          },
          include: INCLUIR_VENTA_COMPLETA,
        });
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          // Comprobante repetido: se recalcula y se reintenta.
          if (error.code === 'P2002' && intento < MAX_INTENTOS_COMPROBANTE) {
            continue;
          }
          if (error.code === 'P2003') {
            throw new NotFoundException(
              'El cliente o alguno de los productos ingresados no existe.',
            );
          }
        }
        throw error;
      }
    }

    throw new ConflictException(
      'No se pudo generar un número de comprobante único. Intente nuevamente.',
    );
  }

  async findAll() {
    return this.prisma.venta.findMany({
      include: INCLUIR_VENTA_COMPLETA,
      orderBy: { fechaHora: 'desc' },
    });
  }

  async findOne(idVenta: number) {
    const venta = await this.prisma.venta.findUnique({
      where: { idVenta },
      include: INCLUIR_VENTA_COMPLETA,
    });
    if (!venta)
      throw new NotFoundException(`Venta con id ${idVenta} no encontrada`);
    return venta;
  }

  async confirmar(idVenta: number, usuario: AuthenticatedUser) {
    return this.prisma.$transaction(async (transaccion) => {
      const venta = await this.buscarVentaPendiente(
        idVenta,
        'confirmar',
        transaccion,
      );

      // RN: no se puede vender a un cliente dado de baja.
      if (!venta.cliente.activo) {
        throw new ConflictException(
          'No se puede confirmar: el cliente está inactivo.',
        );
      }

      const fechaActual = new Date();

      for (const linea of venta.detalles) {
        await this.egresarLineaDeStock(
          linea,
          idVenta,
          usuario,
          transaccion,
          fechaActual,
        );
      }

      return transaccion.venta.update({
        where: { idVenta },
        data: { estado: EstadoVenta.CONFIRMADA },
        include: INCLUIR_VENTA_COMPLETA,
      });
    });
  }

  async cancelar(idVenta: number) {
    await this.buscarVentaPendiente(idVenta, 'cancelar');
    return this.prisma.venta.update({
      where: { idVenta },
      data: { estado: EstadoVenta.CANCELADA },
      include: INCLUIR_VENTA_COMPLETA,
    });
  }

  async entregar(idVenta: number) {
    const venta = await this.buscarVenta(idVenta);
    if (venta.estado !== EstadoVenta.CONFIRMADA) {
      throw new ConflictException(
        `No se puede marcar como entregada una venta en estado ${venta.estado}.`,
      );
    }
    return this.prisma.venta.update({
      where: { idVenta },
      data: { estado: EstadoVenta.ENTREGADA },
      include: INCLUIR_VENTA_COMPLETA,
    });
  }

  private async egresarLineaDeStock(
    linea: DetalleVenta,
    idVenta: number,
    usuario: AuthenticatedUser,
    transaccion: Prisma.TransactionClient,
    fechaActual: Date,
  ) {
    const producto = await transaccion.producto.findUnique({
      where: { idProducto: linea.idProducto },
    });

    if (!producto) {
      throw new NotFoundException(`El producto ${linea.idProducto} no existe`);
    }

    if (!producto.activo) {
      throw new ConflictException(
        `No se puede vender: el producto "${this.nombreProducto(producto)}" está inactivo.`,
      );
    }

    // RN-1: verificación de stock antes de confirmar la venta.
    if (producto.stockActual < linea.cantidad) {
      throw new ConflictException(
        `Stock insuficiente para "${this.nombreProducto(producto)}": disponible ${producto.stockActual}, solicitado ${linea.cantidad}.`,
      );
    }

    // RN-3 / RN-7: FEFO sobre lotes activos, con cantidad y no vencidos.
    const lotes = await transaccion.lote.findMany({
      where: {
        idProducto: linea.idProducto,
        activo: true,
        cantidad: { gt: 0 },
        fechaVencimiento: { gt: fechaActual },
      },
      orderBy: [{ fechaVencimiento: 'asc' }, { idLote: 'asc' }],
    });

    const disponibleEnLotes = lotes.reduce(
      (total, lote) => total + lote.cantidad,
      0,
    );
    if (disponibleEnLotes < linea.cantidad) {
      throw new ConflictException(
        `Stock insuficiente en lotes vigentes para "${this.nombreProducto(producto)}": disponible ${disponibleEnLotes}, solicitado ${linea.cantidad}. Verificá lotes vencidos o sin stock.`,
      );
    }

    const stockInicial = producto.stockActual;
    const stockFinal = stockInicial - linea.cantidad;

    // Actualización atómica (compare-and-swap): si otra operación modificó el
    // stock entre la lectura y la escritura, se aborta para no sobrevender (RNF-3).
    const actualizado = await transaccion.producto.updateMany({
      where: { idProducto: linea.idProducto, stockActual: stockInicial },
      data: { stockActual: stockFinal, fechaUltimaActualizacion: new Date() },
    });
    if (actualizado.count === 0) {
      throw new ConflictException(
        `El stock de "${this.nombreProducto(producto)}" cambió durante la operación. Volvé a intentar.`,
      );
    }

    let restante = linea.cantidad;
    let stockAnterior = stockInicial;

    for (const lote of lotes) {
      if (restante === 0) break;

      const cantidadTomada = Math.min(restante, lote.cantidad);
      restante -= cantidadTomada;

      await transaccion.detalleVentaLote.create({
        data: {
          idDetalleVenta: linea.idDetalle,
          idLote: lote.idLote,
          cantidad: cantidadTomada,
        },
      });

      await transaccion.lote.update({
        where: { idLote: lote.idLote },
        data: { cantidad: lote.cantidad - cantidadTomada },
      });

      const stockNuevo = stockAnterior - cantidadTomada;
      await transaccion.movimientoStock.create({
        data: {
          idProducto: linea.idProducto,
          idUsuario: usuario.idUsuario,
          idLote: lote.idLote,
          tipoOperacion: TipoMovimientoStock.VENTA,
          cantidad: -cantidadTomada,
          stockAnterior,
          stockNuevo,
          motivo: `Egreso por Venta #${idVenta}`,
          referenciaId: idVenta,
        },
      });
      stockAnterior = stockNuevo;
    }
  }

  private async buscarVenta(idVenta: number) {
    const venta = await this.prisma.venta.findUnique({
      where: { idVenta },
      include: { cliente: true },
    });
    if (!venta)
      throw new NotFoundException(`Venta con id ${idVenta} no encontrada`);
    return venta;
  }

  private async buscarVentaPendiente(
    idVenta: number,
    accion: string,
    transaccion: Prisma.TransactionClient = this.prisma,
  ) {
    const venta = await transaccion.venta.findUnique({
      where: { idVenta },
      include: { detalles: true, cliente: true },
    });

    if (!venta)
      throw new NotFoundException(`Venta con id ${idVenta} no encontrada`);
    if (venta.estado !== EstadoVenta.PENDIENTE) {
      throw new ConflictException(
        `No se puede ${accion} la venta porque ya está ${venta.estado}.`,
      );
    }
    return venta;
  }

  private async generarNumeroComprobante(
    tipoComprobante: TipoComprobante,
  ): Promise<string> {
    const ultima = await this.prisma.venta.findFirst({
      where: { tipoComprobante },
      orderBy: { numeroComprobante: 'desc' },
      select: { numeroComprobante: true },
    });

    const ultimoNumero = ultima
      ? Number.parseInt(ultima.numeroComprobante.split('-').pop() ?? '0', 10)
      : 0;
    const siguiente = (Number.isNaN(ultimoNumero) ? 0 : ultimoNumero) + 1;

    return `${this.prefijoComprobante(tipoComprobante)}-0001-${String(siguiente).padStart(8, '0')}`;
  }

  private prefijoComprobante(tipoComprobante: TipoComprobante): string {
    switch (tipoComprobante) {
      case TipoComprobante.FACTURA_A:
        return 'FCA';
      case TipoComprobante.FACTURA_B:
        return 'FCB';
      case TipoComprobante.REMITO:
        return 'RTO';
    }
  }

  private nombreProducto(producto: {
    descripcion: string | null;
    codigoInterno: string;
  }): string {
    return producto.descripcion ?? producto.codigoInterno;
  }

  private calcularLineasDeVenta(detalles: CreateSaleDetailDto[]) {
    return detalles.map((d) => ({
      idProducto: d.idProducto,
      cantidad: d.cantidad,
      precioUnitarioHistorico: new Prisma.Decimal(d.precioUnitario),
      subtotalLinea: new Prisma.Decimal(d.precioUnitario).mul(d.cantidad),
    }));
  }

  private calcularSubtotal(lineas: { subtotalLinea: Prisma.Decimal }[]) {
    return lineas.reduce(
      (total, linea) => total.plus(linea.subtotalLinea),
      new Prisma.Decimal(0),
    );
  }
}
