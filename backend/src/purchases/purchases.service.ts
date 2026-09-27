import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { CreatePurchaseDetailDto } from './dto/create-purchase-detail.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import {
  DetalleCompra,
  EstadoCompra,
  Prisma,
  TipoMovimientoStock,
} from '../generated/prisma/client';

/** Que el listado y el detalle vengan resueltos en una sola consulta. */
const INCLUIR_COMPRA_COMPLETA = {
  proveedor: true,
  // Sin `usuario: true`: eso filtraría el hash de la contraseña. Acá va sólo lo publicable.
  usuario: {
    select: { idUsuario: true, nombre: true, apellido: true, username: true, rol: true },
  },
  detalles: { include: { producto: true } },
} as const;

@Injectable()
export class PurchasesService {
  constructor(private readonly prisma: PrismaService) {}

  // ==================================================================
  // RFQ-12 | Registrar compra
  //
  // La compra queda en PENDIENTE: registrar NO mueve stock.
  // El stock entra recién al confirmar.
  // ==================================================================
  async create(dto: CreatePurchaseDto, usuario: AuthenticatedUser) {
    await this.verificarQueElProveedorExiste(dto.idProveedor);
    await this.verificarQueLosProductosExisten(dto.detalles);

    const lineas = this.calcularLineasDeCompra(dto.detalles);
    const subtotal = this.calcularSubtotal(lineas);

    return this.prisma.compra.create({
      data: {
        idProveedor: dto.idProveedor,
        idUsuario: usuario.idUsuario,
        numeroComprobante: dto.numeroComprobante ?? null,
        fechaHora: dto.fechaHora ? new Date(dto.fechaHora) : new Date(),
        tipoComprobante: dto.tipoComprobante,
        subtotal,
        total: subtotal, // no hay impuestos: el total es el subtotal
        detalles: { create: lineas },
      },
      include: INCLUIR_COMPRA_COMPLETA,
    });
  }

  // RFQ-15 | Listar compras, de la más reciente a la más antigua
  async findAll() {
    return this.prisma.compra.findMany({
      include: INCLUIR_COMPRA_COMPLETA,
      orderBy: { fechaHora: 'desc' },
    });
  }

  // RFQ-15 | Ver una compra con su detalle
  async findOne(idCompra: number) {
    const compra = await this.prisma.compra.findUnique({
      where: { idCompra },
      include: INCLUIR_COMPRA_COMPLETA,
    });

    if (!compra) {
      throw new NotFoundException(`Compra con id ${idCompra} no encontrada`);
    }

    return compra;
  }

  // ==================================================================
  // RFQ-17 / RFQ-18 | Confirmar compra
  //
  // Acá sí ingresa el stock. Todo va dentro de una transacción: si una
  // línea falla, no entra ninguna.
  // ==================================================================
  async confirmar(idCompra: number, usuario: AuthenticatedUser) {
    return this.prisma.$transaction(async (transaccion) => {
      const compra = await this.buscarCompraPendiente(idCompra, 'confirmar');

      for (const linea of compra.detalles) {
        await this.ingresarLineaAlStock(linea, idCompra, usuario, transaccion);
      }

      return transaccion.compra.update({
        where: { idCompra },
        data: { estado: EstadoCompra.CONFIRMADA },
        include: INCLUIR_COMPRA_COMPLETA,
      });
    });
  }

  // Caso de uso 32 | Cancelar una compra que todavía no se confirmó
  async cancelar(idCompra: number) {
    await this.buscarCompraPendiente(idCompra, 'cancelar');

    return this.prisma.compra.update({
      where: { idCompra },
      data: { estado: EstadoCompra.CANCELADA },
      include: INCLUIR_COMPRA_COMPLETA,
    });
  }

  // ------------------------------------------------------------------
  // Confirmación
  // ------------------------------------------------------------------

  /**
   * Ingresa al stock todo lo comprado en una línea, en este orden:
   *   1. crea el lote, o le suma la cantidad si ya existía (RN-12)
   *   2. suma al stock del producto (RN-09 / RN-10)
   *   3. actualiza el costo del producto y lo deja registrado (RFQ-38)
   *   4. deja el movimiento con el stock previo y el nuevo (RN-06)
   */
  private async ingresarLineaAlStock(
    linea: DetalleCompra,
    idCompra: number,
    usuario: AuthenticatedUser,
    transaccion: Prisma.TransactionClient,
  ): Promise<void> {
    const { numeroLote, fechaVencimiento } = linea;

    if (!numeroLote || !fechaVencimiento) {
      throw new ConflictException(
        `El detalle ${linea.idDetalleCompra} de la compra ${idCompra} no tiene lote definido`,
      );
    }

    // NFR-3: el lock de fila hace que dos compras simultáneas del mismo
    // producto no se pisen. Sin esto, ambas leen el mismo stock_actual y la
    // segunda sobrescribe a la primera, perdiendo mercadería.
    const producto = await this.bloquearYLeerProducto(linea.idProducto, transaccion);

    // Leído del producto recién bloqueado: si la misma compra trae dos líneas
    // del mismo producto, la segunda parte del stock ya actualizado.
    const stockResultante = producto.stock_actual + linea.cantidad;

    const lote = await this.crearOSumarLote(
      { ...linea, numeroLote, fechaVencimiento },
      transaccion,
    );

    await transaccion.producto.update({
      where: { idProducto: linea.idProducto },
      data: {
        stockActual: stockResultante,
        precioCosto: linea.precioCostoHistorico,
        fechaUltimaActualizacion: new Date(),
      },
    });

    await transaccion.historialPrecio.create({
      data: {
        idProducto: linea.idProducto,
        idUsuario: usuario.idUsuario,
        precioCostoAnterior: producto.precio_costo,
        precioCostoNuevo: linea.precioCostoHistorico,
      },
    });

    await transaccion.movimientoStock.create({
      data: {
        idProducto: linea.idProducto,
        idUsuario: usuario.idUsuario,
        idLote: lote.idLote,
        tipoOperacion: TipoMovimientoStock.COMPRA,
        cantidad: linea.cantidad,
        stockAnterior: producto.stock_actual,
        stockNuevo: stockResultante,
        motivo: `Ingreso por Compra #${idCompra}`,
        referenciaId: idCompra,
      },
    });
  }

  /**
   * NFR-3 | Lee el producto bloqueando la fila hasta el fin de la transacción.
   *
   * `FOR UPDATE` le dice a la base: "esperame que estoy escribiendo esto". Así
   * una segunda confirmación del mismo producto queda esperando en lugar de
   * leer un stock viejo y pisar al primero.
   */
  private async bloquearYLeerProducto(
    idProducto: number,
    transaccion: Prisma.TransactionClient,
  ) {
    const productos = await transaccion.$queryRaw<
      { stock_actual: number; precio_costo: Prisma.Decimal }[]
    >`
      SELECT stock_actual, precio_costo
      FROM "Producto"
      WHERE id_producto = ${idProducto}
      FOR UPDATE
    `;

    const producto = productos[0];

    if (!producto) {
      throw new NotFoundException(`El producto ${idProducto} no existe`);
    }

    return producto;
  }

  /**
   * RN-12: el número de lote no se repite para un mismo producto.
   * Si el lote no existe se crea con toda la cantidad; si existe, se le suma.
   */
  private crearOSumarLote(
    linea: DetalleCompra,
    transaccion: Prisma.TransactionClient,
  ) {
    return transaccion.lote.upsert({
      where: {
        idProducto_numeroLote: {
          idProducto: linea.idProducto,
          numeroLote: linea.numeroLote as string,
        },
      },
      create: {
        idProducto: linea.idProducto,
        numeroLote: linea.numeroLote as string,
        cantidad: linea.cantidad,
        fechaVencimiento: linea.fechaVencimiento as Date,
      },
      update: { cantidad: { increment: linea.cantidad } },
    });
  }

  /** Una compra cancelada o confirmada no se vuelve a tocar. */
  private async buscarCompraPendiente(idCompra: number, accion: string) {
    const compra = await this.prisma.compra.findUnique({
      where: { idCompra },
      // Orden fijo a propósito: todos los locks de producto se toman en el
      // mismo orden global, así dos compras simultáneas no pueden deadlockear.
      include: { detalles: { orderBy: { idDetalleCompra: 'asc' } } },
    });

    if (!compra) {
      throw new NotFoundException(`Compra con id ${idCompra} no encontrada`);
    }

    if (compra.estado !== EstadoCompra.PENDIENTE) {
      throw new ConflictException(
        `No se puede ${accion} la compra ${idCompra} porque ya está ${compra.estado}`,
      );
    }

    return compra;
  }

  // ------------------------------------------------------------------
  // Validaciones
  // ------------------------------------------------------------------

  private async verificarQueElProveedorExiste(idProveedor: number): Promise<void> {
    const proveedor = await this.prisma.proveedor.findUnique({
      where: { idProveedor },
    });

    if (!proveedor) {
      throw new NotFoundException(`El proveedor con id ${idProveedor} no existe`);
    }
  }

  private async verificarQueLosProductosExisten(
    detalles: CreatePurchaseDetailDto[],
  ): Promise<void> {
    const idsProductos = [...new Set(detalles.map((detalle) => detalle.idProducto))];

    const productos = await this.prisma.producto.findMany({
      where: { idProducto: { in: idsProductos }, activo: true },
    });

    if (productos.length !== idsProductos.length) {
      throw new NotFoundException(
        'Uno o más productos no existen o están inactivos',
      );
    }
  }

  // ------------------------------------------------------------------
  // Cálculos (RFQ-14: los importes los calcula el backend)
  // ------------------------------------------------------------------

  /** Convierte cada detalle del body en una línea con sus importes ya calculados. */
  private calcularLineasDeCompra(detalles: CreatePurchaseDetailDto[]) {
    return detalles.map((detalle) => ({
      idProducto: detalle.idProducto,
      cantidad: detalle.cantidad,
      precioCostoHistorico: new Prisma.Decimal(detalle.precioCosto),
      subtotalLinea: new Prisma.Decimal(detalle.precioCosto).mul(detalle.cantidad),
      numeroLote: detalle.numeroLote,
      fechaVencimiento: new Date(detalle.fechaVencimiento),
    }));
  }

  private calcularSubtotal(lineas: { subtotalLinea: Prisma.Decimal }[]): Prisma.Decimal {
    return lineas.reduce(
      (total, linea) => total.plus(linea.subtotalLinea),
      new Prisma.Decimal(0),
    );
  }
}
