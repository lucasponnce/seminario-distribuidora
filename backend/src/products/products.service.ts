import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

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
  async update(id: number, dto: UpdateProductDto) {
    // Buscamos sin filtrar por activo para permitir reactivar productos dados de baja
    const producto = await this.prisma.producto.findUnique({
      where: { idProducto: id },
    });

    if (!producto) {
      throw new NotFoundException(`Producto con id ${id} no encontrado`);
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

    try {
      return await this.prisma.producto.update({
        where: { idProducto: id },
        data: { ...dto, fechaUltimaActualizacion: new Date() },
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

  // Eliminamos un producto (borrado real con protección de integridad)
  async remove(id: number) {
    const producto = await this.prisma.producto.findUnique({
      where: { idProducto: id },
    });

    if (!producto) {
      throw new NotFoundException(`Producto con id ${id} no encontrado`);
    }

    try {
      return await this.prisma.producto.delete({
        where: { idProducto: id },
      });
    } catch (error) {
      if (esErrorDeRestriccionDePrisma(error)) {
        throw new ConflictException(
          'No se puede eliminar: el producto tiene registros asociados.',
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
}

function esErrorDeRestriccionDePrisma(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2003'
  );
}

function esErrorDuplicadoDePrisma(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}
