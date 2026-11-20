import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { HistorialPreciosService } from '../historial-precios/historial-precios.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Prisma } from '../generated/prisma/client';

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly historialPreciosService: HistorialPreciosService,
  ) {}

  // Creamos el producto
  async create(dto: CreateProductDto) {
    // Verificamos que exista la categoría
    const categoria = await this.prisma.categoria.findUnique({
      where: { idCategoria: dto.idCategoria },
    });

    if (!categoria) {
      throw new NotFoundException('La categoría no existe');
    }

    // Verificamos códigos repetidos
    await this.verificarCodigosNoDuplicados(
      dto.codigoInterno,
      dto.codigoBarras,
    );

    try {
      return await this.prisma.producto.create({ data: dto });
    } catch (error) {
      // Solapamiento por carrera de concurrencia
      if (esErrorDuplicadoDePrisma(error)) {
        throw new ConflictException(
          'El código interno o código de barras ya está en uso',
        );
      }
      throw error;
    }
  }

  // Buscamos todos los productos
  async findAll() {
    return this.prisma.producto.findMany({
      include: { categoria: true },
      orderBy: { idProducto: 'asc' },
    });
  }

  // Buscamos producto por id
  async findOne(id: number) {
    const producto = await this.prisma.producto.findUnique({
      where: { idProducto: id, activo: true },
      include: { categoria: true },
    });

    if (!producto) {
      throw new NotFoundException(`Producto con id ${id} no encontrado`);
    }

    return producto;
  }

  // Actualizamos un producto
  async update(id: number, dto: UpdateProductDto, usuario: AuthenticatedUser) {
    // Buscamos sin filtrar por activo para permitir reactivar productos dados de baja
    const producto = await this.prisma.producto.findUnique({
      where: { idProducto: id },
    });

    if (!producto) {
      throw new NotFoundException(`Producto con id ${id} no encontrado`);
    }

    // La baja es lógica: solo se valida cuando la intención explícita es pasar de
    // activo a inactivo. Editar la descripción o los precios de un producto que
    // todavía tiene stock en depósito no debe disparar este bloqueo.
    const esBajaLogica = dto.activo === false && producto.activo === true;
    if (esBajaLogica && producto.stockActual > 0) {
      throw new ConflictException(
        `No se puede dar de baja: el producto aún tiene ${producto.stockActual} unidades en depósito. Liquidalo, devolvelo o hacé un ajuste de stock antes de darlo de baja.`,
      );
    }

    if (dto.idCategoria) {
      const categoria = await this.prisma.categoria.findUnique({
        where: { idCategoria: dto.idCategoria },
      });

      if (!categoria) {
        throw new NotFoundException('La categoría no existe');
      }
    }

    // Verificamos que los códigos no estén en uso por otro producto
    await this.verificarCodigosNoDuplicados(
      dto.codigoInterno,
      dto.codigoBarras,
      id,
    );

    // RF-38 / RN-06: detectamos si cambió algún precio para registrar el historial.
    const cambioPrecio =
      (dto.precioCosto !== undefined &&
        Number(producto.precioCosto) !== Number(dto.precioCosto)) ||
      (dto.precioVenta !== undefined &&
        Number(producto.precioVenta) !== Number(dto.precioVenta)) ||
      (dto.precioVentaMayorista !== undefined &&
        Number(producto.precioVentaMayorista) !==
          Number(dto.precioVentaMayorista));

    try {
      return await this.prisma.$transaction(async (tx) => {
        const actualizado = await tx.producto.update({
          where: { idProducto: id },
          data: { ...dto, fechaUltimaActualizacion: new Date() },
        });

        if (cambioPrecio) {
          await this.historialPreciosService.registrar(tx, {
            idProducto: id,
            idUsuario: usuario.idUsuario,
            precioCostoAnterior: Number(producto.precioCosto),
            precioCostoNuevo:
              dto.precioCosto !== undefined
                ? Number(dto.precioCosto)
                : Number(producto.precioCosto),
            precioVentaAnterior: Number(producto.precioVenta),
            precioVentaNuevo:
              dto.precioVenta !== undefined
                ? Number(dto.precioVenta)
                : Number(producto.precioVenta),
            precioMayoristaAnterior: Number(producto.precioVentaMayorista),
            precioMayoristaNuevo:
              dto.precioVentaMayorista !== undefined
                ? Number(dto.precioVentaMayorista)
                : Number(producto.precioVentaMayorista),
          });
        }

        return actualizado;
      });
    } catch (error) {
      if (esErrorDuplicadoDePrisma(error)) {
        throw new ConflictException(
          'El código interno o código de barras ya está en uso',
        );
      }
      throw error;
    }
  }

  // Chequea que los códigos no estén en uso por otro producto
  private async verificarCodigosNoDuplicados(
    codigoInterno?: string,
    codigoBarras?: string,
    idProductoExcluido?: number,
  ) {
    const condiciones: Array<Record<string, string>> = [];
    if (codigoInterno) {
      condiciones.push({ codigoInterno });
    }
    if (codigoBarras) {
      condiciones.push({ codigoBarras });
    }

    if (condiciones.length === 0) {
      return;
    }

    const existe = await this.prisma.producto.findFirst({
      where: {
        OR: condiciones,
        ...(idProductoExcluido
          ? { NOT: { idProducto: idProductoExcluido } }
          : {}),
      },
    });

    if (existe) {
      throw new ConflictException(
        'El código interno o código de barras ya está en uso',
      );
    }
  }

  async findByBarcode(codigoBarras: string) {
    const producto = await this.prisma.producto.findUnique({
      where: {
        codigoBarras: codigoBarras,
        activo: true, // no hay que escanear productos inactivos
      },
      include: {
        categoria: true,
      },
    });

    if (!producto) {
      throw new NotFoundException(
        `No se encontró ningún producto activo con el código de barras: ${codigoBarras}`,
      );
    }

    return producto;
  }
}

function esErrorDuplicadoDePrisma(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}
