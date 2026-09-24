import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';

@Injectable()
export class ProvidersService {
  constructor(private readonly prisma: PrismaService) {}

  // Creamos el proveedor
  async create(dto: CreateProviderDto) {
    // Verificamos primero que el CUIT no esté registrado
    const existe = await this.prisma.proveedor.findUnique({
      where: { cuit: dto.cuit },
    });

    if (existe) {
      throw new ConflictException('El CUIT ya está registrado');
    }

    try {
      return await this.prisma.proveedor.create({
        data: dto,
      });
    } catch (error) {
      // Solapamiento por carrera de concurrencia
      if (esErrorDuplicadoDePrisma(error)) {
        throw new ConflictException('El CUIT ya está registrado');
      }
      throw error;
    }
  }

  // Buscamos a todos los proveedores
  async findAll() {
    return this.prisma.proveedor.findMany({
      orderBy: { idProveedor: 'asc' },
    });
  }

  // Buscamos un proveedor por id
  async findOne(id: number) {
    const proveedor = await this.prisma.proveedor.findUnique({
      where: { idProveedor: id, activo: true },
    });

    if (!proveedor) {
      throw new NotFoundException(`Proveedor con id ${id} no encontrado`);
    }

    return proveedor;
  }

  // Actualizamos un proveedor
  async update(id: number, dto: UpdateProviderDto) {
    // Buscamos sin filtrar por activo para permitir reactivar proveedores dados de baja
    const proveedor = await this.prisma.proveedor.findUnique({
      where: { idProveedor: id },
    });

    if (!proveedor) {
      throw new NotFoundException(`Proveedor con id ${id} no encontrado`);
    }

    // Si se cambia el CUIT, verificamos que no pertenezca a otro proveedor
    if (dto.cuit) {
      const existe = await this.prisma.proveedor.findFirst({
        where: {
          cuit: dto.cuit,
          NOT: {
            idProveedor: id,
          },
        },
      });

      if (existe) {
        throw new ConflictException('El CUIT ya está registrado');
      }
    }

    try {
      return await this.prisma.proveedor.update({
        where: { idProveedor: id },
        data: dto,
      });
    } catch (error) {
      // Solapamiento por carrera de concurrencia
      if (esErrorDuplicadoDePrisma(error)) {
        throw new ConflictException('El CUIT ya está registrado');
      }
      throw error;
    }
  }

  // Eliminamos un proveedor (borrado real con protección de integridad)
  async remove(id: number) {
    const proveedor = await this.prisma.proveedor.findUnique({
      where: { idProveedor: id },
    });

    if (!proveedor) {
      throw new NotFoundException(`Proveedor con id ${id} no encontrado`);
    }

    try {
      return await this.prisma.proveedor.delete({
        where: { idProveedor: id },
      });
    } catch (error) {
      if (esErrorDeRestriccionDePrisma(error)) {
        throw new ConflictException(
          'No se puede eliminar: el proveedor tiene compras asociadas.',
        );
      }
      throw error;
    }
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

function esErrorDeRestriccionDePrisma(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2003'
  );
}
