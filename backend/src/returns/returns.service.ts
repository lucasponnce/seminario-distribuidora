import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReturnDto } from './dto/create-return.dto';
import { CreateReturnDetailDto } from './dto/create-return-detail.dto';
import { UpdateReturnDto } from './dto/update-return.dto';
import { ReviewReturnDto } from './dto/review-return.dto';
import { FindReturnsDto } from './dto/find-returns.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { EstadoDevolucion, EstadoVenta, Prisma, TipoMovimientoStock } from '../generated/prisma/client';

const USUARIO_BASICO = { select: { idUsuario: true, nombre: true, apellido: true, username: true, rol: true } } as const;

const INCLUIR_DEVOLUCION = {
  venta: { include: { cliente: true, usuario: USUARIO_BASICO } },
  usuarioRegistra: USUARIO_BASICO,
  usuarioRevisa: USUARIO_BASICO,
  detalles: { include: { producto: true } },
} as const;

const INCLUIR_VENTA = {
  ...INCLUIR_DEVOLUCION.venta.include,
  detalles: { include: { producto: true } },
  devoluciones: { include: { detalles: true } },
} as const;

type VentaDevolucion = Prisma.VentaGetPayload<{ include: typeof INCLUIR_VENTA }>;
type DetalleConProducto = Prisma.DetalleDevolucionGetPayload<{ include: { producto: true } }>;

@Injectable()
export class ReturnsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateReturnDto, usuario: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      const venta = await this.buscarVenta(tx, dto.idVenta);
      this.validarDetalles(dto.detalles, venta, dto.idVenta);
      return tx.devolucion.create({
        data: { idVenta: dto.idVenta, idUsuario: usuario.idUsuario, motivo: dto.motivo.trim(), detalles: { create: dto.detalles } },
        include: INCLUIR_DEVOLUCION,
      });
    });
  }

  async update(idDevolucion: number, dto: UpdateReturnDto) {
    return this.prisma.$transaction(async (tx) => {
      const devolucion = await tx.devolucion.findUnique({ where: { idDevolucion } });
      if (!devolucion) throw new NotFoundException(`Devolución ${idDevolucion} no encontrada.`);
      if (devolucion.estado !== EstadoDevolucion.PENDIENTE) throw new ConflictException('Sólo se pueden modificar devoluciones pendientes.');
      if (!dto.motivo && !dto.detalles) throw new BadRequestException('Indicá el motivo o los productos a modificar.');

      if (dto.detalles) {
        const venta = await this.buscarVenta(tx, devolucion.idVenta);
        this.validarDetalles(dto.detalles, venta, devolucion.idVenta, idDevolucion);
      }

      const { count } = await tx.devolucion.updateMany({
        where: { idDevolucion, estado: EstadoDevolucion.PENDIENTE },
        data: { motivo: dto.motivo?.trim() ?? devolucion.motivo },
      });
      if (!count) throw new ConflictException('La devolución ya fue resuelta.');

      if (dto.detalles) {
        await tx.detalleDevolucion.deleteMany({ where: { idDevolucion } });
        await tx.detalleDevolucion.createMany({ data: dto.detalles.map((detalle) => ({ ...detalle, idDevolucion })) });
      }

      return tx.devolucion.findUniqueOrThrow({ where: { idDevolucion }, include: INCLUIR_DEVOLUCION });
    });
  }

  async findAll(dto: FindReturnsDto) {
    return this.prisma.devolucion.findMany({
      where: { estado: dto.estado, idVenta: dto.idVenta },
      include: INCLUIR_DEVOLUCION,
      orderBy: { fechaHora: 'desc' },
    });
  }

  async findOne(idDevolucion: number) {
    const devolucion = await this.prisma.devolucion.findUnique({ where: { idDevolucion }, include: INCLUIR_DEVOLUCION });
    if (!devolucion) throw new NotFoundException(`Devolución ${idDevolucion} no encontrada.`);
    return devolucion;
  }

  async revisar(idDevolucion: number, dto: ReviewReturnDto, usuario: AuthenticatedUser) {
    return this.prisma.$transaction(async (tx) => {
      const devolucion = await tx.devolucion.findUnique({ where: { idDevolucion }, include: { detalles: { include: { producto: true } } } });
      if (!devolucion) throw new NotFoundException(`Devolución ${idDevolucion} no encontrada.`);
      if (devolucion.estado !== EstadoDevolucion.PENDIENTE) throw new ConflictException('La devolución ya fue resuelta.');

      const observaciones = dto.observaciones?.trim() || null;
      if (dto.estado === EstadoDevolucion.RECHAZADA && !observaciones) throw new BadRequestException('Las observaciones son obligatorias al rechazar.');

      const { count } = await tx.devolucion.updateMany({
        where: { idDevolucion, estado: EstadoDevolucion.PENDIENTE },
        data: { estado: dto.estado, idUsuarioRevision: usuario.idUsuario, fechaResolucion: new Date(), observaciones },
      });
      if (!count) throw new ConflictException('La devolución ya fue resuelta.');

      if (dto.estado === EstadoDevolucion.ACEPTADA) {
        for (const detalle of devolucion.detalles) await this.reingresarAlStock(tx, devolucion, detalle, usuario);
      } else {
        await tx.movimientoStock.createMany({
          data: devolucion.detalles.map((detalle) => ({
            idProducto: detalle.idProducto, idUsuario: usuario.idUsuario, tipoOperacion: TipoMovimientoStock.DEVOLUCION,
            cantidad: 0, stockAnterior: detalle.producto.stockActual, stockNuevo: detalle.producto.stockActual,
            motivo: `Devolución #${idDevolucion} rechazada`, referenciaId: idDevolucion,
          })),
        });
      }

      return tx.devolucion.findUniqueOrThrow({ where: { idDevolucion }, include: INCLUIR_DEVOLUCION });
    });
  }

  private async buscarVenta(tx: Prisma.TransactionClient, idVenta: number): Promise<VentaDevolucion> {
    const venta = await tx.venta.findUnique({ where: { idVenta }, include: INCLUIR_VENTA });
    if (!venta) throw new NotFoundException(`Venta ${idVenta} no encontrada.`);
    if (venta.estado !== EstadoVenta.CONFIRMADA && venta.estado !== EstadoVenta.ENTREGADA) {
      throw new ConflictException(`La venta ${idVenta} no está confirmada ni entregada.`);
    }
    return venta;
  }

  private validarDetalles(detalles: CreateReturnDetailDto[], venta: VentaDevolucion, idVenta: number, excluirIdDevolucion?: number) {
    const productos = new Set<number>();
    for (const detalle of detalles) {
      if (productos.has(detalle.idProducto)) throw new BadRequestException(`El producto ${detalle.idProducto} está repetido.`);
      productos.add(detalle.idProducto);

      const lineas = venta.detalles.filter((linea) => linea.idProducto === detalle.idProducto);
      if (!lineas.length) throw new ConflictException(`El producto ${detalle.idProducto} no pertenece a la venta ${idVenta}.`);

      const vendida = lineas.reduce((total, linea) => total + linea.cantidad, 0);
      const devuelta = venta.devoluciones
        .filter((devolucion) => devolucion.idDevolucion !== excluirIdDevolucion && devolucion.estado !== EstadoDevolucion.RECHAZADA)
        .flatMap((devolucion) => devolucion.detalles)
        .filter((linea) => linea.idProducto === detalle.idProducto)
        .reduce((total, linea) => total + linea.cantidad, 0);

      const disponible = vendida - devuelta;
      if (detalle.cantidad > disponible) {
        const producto = lineas[0].producto;
        const nombre = producto.descripcion ?? producto.codigoInterno;
        throw new ConflictException(`No se pueden devolver ${detalle.cantidad} de ${nombre}: disponible ${disponible}.`);
      }
    }
  }

  private async reingresarAlStock(
    tx: Prisma.TransactionClient,
    devolucion: { idDevolucion: number; idVenta: number },
    detalle: DetalleConProducto,
    usuario: AuthenticatedUser,
  ) {
    const producto = detalle.producto;
    if (!producto.activo) throw new ConflictException(`El producto ${detalle.idProducto} no existe o está inactivo.`);

    const fecha = new Date();
    // Lote original activo y vigente; si no hay, el primer lote FEFO.
    const asignacion = await tx.detalleVentaLote.findFirst({
      where: { detalleVenta: { idVenta: devolucion.idVenta, idProducto: detalle.idProducto }, lote: { activo: true, fechaVencimiento: { gt: fecha } } },
      include: { lote: true },
      orderBy: [{ lote: { fechaVencimiento: 'asc' } }, { idLote: 'asc' }],
    });
    const lote = asignacion?.lote ?? (await tx.lote.findFirst({
      where: { idProducto: detalle.idProducto, activo: true, fechaVencimiento: { gt: fecha } },
      orderBy: [{ fechaVencimiento: 'asc' }, { idLote: 'asc' }],
    }));
    if (!lote) throw new ConflictException(`No hay lotes activos y vigentes para el producto ${detalle.idProducto}.`);

    const stockNuevo = producto.stockActual + detalle.cantidad;
    await tx.lote.update({ where: { idLote: lote.idLote }, data: { cantidad: { increment: detalle.cantidad } } });
    await tx.movimientoStock.create({
      data: {
        idProducto: detalle.idProducto, idUsuario: usuario.idUsuario, idLote: lote.idLote,
        tipoOperacion: TipoMovimientoStock.DEVOLUCION, cantidad: detalle.cantidad,
        stockAnterior: producto.stockActual, stockNuevo,
        motivo: `Reingreso por Devolución #${devolucion.idDevolucion}`, referenciaId: devolucion.idDevolucion,
      },
    });
    await tx.producto.update({
      where: { idProducto: detalle.idProducto },
      data: { stockActual: { increment: detalle.cantidad }, fechaUltimaActualizacion: new Date() },
    });
  }
}
