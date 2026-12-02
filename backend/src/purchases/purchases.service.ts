import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { CreatePurchaseDetailDto } from './dto/create-purchase-detail.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { EstadoCompra, Prisma, TipoMovimientoStock } from '../generated/prisma/client';

const INCLUIR_COMPRA_COMPLETA = {
  proveedor: true,
  usuario: { select: { idUsuario: true, nombre: true, apellido: true, username: true, rol: true } },
  detalles: { include: { producto: true } },
} as const;

@Injectable()
export class PurchasesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreatePurchaseDto, usuario: AuthenticatedUser) {
    const lineas = this.calcularLineasDeCompra(dto.detalles);
    const subtotal = this.calcularSubtotal(lineas);

    try {
      return await this.prisma.compra.create({
        data: {
          idProveedor: dto.idProveedor,
          idUsuario: usuario.idUsuario,
          numeroComprobante: dto.numeroComprobante ?? null,
          fechaHora: dto.fechaHora ? new Date(dto.fechaHora) : new Date(),
          tipoComprobante: dto.tipoComprobante,
          subtotal,
          total: subtotal,
          detalles: { create: lineas },
        },
        include: INCLUIR_COMPRA_COMPLETA,
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003') {
        throw new NotFoundException('El proveedor o alguno de los productos ingresados no existe.');
      }
      throw error;
    }
  }

  async findAll() {
    return this.prisma.compra.findMany({
      include: INCLUIR_COMPRA_COMPLETA,
      orderBy: { fechaHora: 'desc' },
    });
  }

  async findOne(idCompra: number) {
    const compra = await this.prisma.compra.findUnique({
      where: { idCompra },
      include: INCLUIR_COMPRA_COMPLETA,
    });
    if (!compra) throw new NotFoundException(`Compra con id ${idCompra} no encontrada`);
    return compra;
  }

  async confirmar(idCompra: number, usuario: AuthenticatedUser) {
    return this.prisma.$transaction(async (transaccion) => {
      // Pasamos el tx para que la búsqueda esté dentro de la transacción
      const compra = await this.buscarCompraPendiente(idCompra, 'confirmar', transaccion);

      // Validación Máquina de Estados: Proveedor Activo
      if (!compra.proveedor.activo) {
        throw new ConflictException('No se puede confirmar: el proveedor está inactivo.');
      }

      const fechaActual = new Date();

      for (const linea of compra.detalles) {
        // Validación Máquina de Estados: Lote no vencido
        if (!linea.fechaVencimiento || linea.fechaVencimiento <= fechaActual) {
          throw new ConflictException(`El lote ${linea.numeroLote} ya se encuentra vencido.`);
        }
        await this.ingresarLineaAlStock(linea, idCompra, usuario, transaccion);
      }

      return transaccion.compra.update({
        where: { idCompra },
        data: { estado: EstadoCompra.CONFIRMADA },
        include: INCLUIR_COMPRA_COMPLETA,
      });
    });
  }

  async cancelar(idCompra: number) {
    await this.buscarCompraPendiente(idCompra, 'cancelar');
    return this.prisma.compra.update({
      where: { idCompra },
      data: { estado: EstadoCompra.CANCELADA },
      include: INCLUIR_COMPRA_COMPLETA,
    });
  }

  private async ingresarLineaAlStock(
    linea: any, 
    idCompra: number, 
    usuario: AuthenticatedUser, 
    transaccion: Prisma.TransactionClient
  ) {
    const producto = await transaccion.producto.findUnique({
      where: { idProducto: linea.idProducto },
    });

    if (!producto) throw new NotFoundException(`El producto ${linea.idProducto} no existe`);

    const stockResultante = producto.stockActual + linea.cantidad;

    let lote;
    try {
      lote = await transaccion.lote.create({
        data: {
          idProducto: linea.idProducto,
          numeroLote: linea.numeroLote as string,
          cantidad: linea.cantidad,
          fechaVencimiento: linea.fechaVencimiento as Date,
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException(
          `El lote "${linea.numeroLote}" ya existe para este producto. Los lotes no pueden repetirse.`,
        );
      }
      throw error;
    }

    await transaccion.producto.update({
      where: { idProducto: linea.idProducto },
      data: { stockActual: stockResultante },
    });

    await transaccion.movimientoStock.create({
      data: {
        idProducto: linea.idProducto,
        idUsuario: usuario.idUsuario,
        idLote: lote.idLote,
        tipoOperacion: TipoMovimientoStock.COMPRA,
        cantidad: linea.cantidad,
        stockAnterior: producto.stockActual,
        stockNuevo: stockResultante,
        motivo: `Ingreso por Compra #${idCompra}`,
        referenciaId: idCompra,
      },
    });
  }

  private async buscarCompraPendiente(idCompra: number, accion: string, tx: Prisma.TransactionClient = this.prisma) {
    const compra = await tx.compra.findUnique({
      where: { idCompra },
      include: { detalles: true, proveedor: true },
    });

    if (!compra) throw new NotFoundException(`Compra con id ${idCompra} no encontrada`);
    if (compra.estado !== EstadoCompra.PENDIENTE) {
      throw new ConflictException(`No se puede ${accion} la compra porque ya está ${compra.estado}.`);
    }
    return compra;
  }

  private calcularLineasDeCompra(detalles: CreatePurchaseDetailDto[]) {
    return detalles.map((d) => ({
      idProducto: d.idProducto,
      cantidad: d.cantidad,
      precioCostoHistorico: new Prisma.Decimal(d.precioCosto),
      subtotalLinea: new Prisma.Decimal(d.precioCosto).mul(d.cantidad),
      numeroLote: d.numeroLote,
      fechaVencimiento: new Date(d.fechaVencimiento),
    }));
  }

  private calcularSubtotal(lineas: any[]) {
    return lineas.reduce((total, linea) => total.plus(linea.subtotalLinea), new Prisma.Decimal(0));
  }
}