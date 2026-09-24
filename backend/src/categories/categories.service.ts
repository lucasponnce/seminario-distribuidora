import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  // Creamos la categoría
  async create(dto: CreateCategoryDto) {
    // Primero verificamos si ya existe
    const existe = await this.prisma.categoria.findFirst({
      where: { nombre: dto.nombre },
    });

    // Si existe, lanzamos error
    if (existe) {
      throw new ConflictException('La categoría ya existe');
    }

    try {
      return await this.prisma.categoria.create({
        data: dto,
      });
    } catch (error) {
      // Solapamiento por carrera de concurrencia
      if (esErrorDuplicadoDePrisma(error)) {
        throw new ConflictException('La categoría ya existe');
      }
      throw error;
    }
  }

  // Buscamos todas
  async findAll() {
    return this.prisma.categoria.findMany({
      orderBy: { idCategoria: 'asc' },
    });
  }

  // Buscamos por id
  async findOne(id: number) {
    const categoria = await this.prisma.categoria.findUnique({
      where: { idCategoria: id, activo: true },
    });

    // Si no existe, lanzamos error
    if (!categoria) {
      throw new NotFoundException(`Categoría con id ${id} no encontrada`);
    }

    return categoria;
  }

  // Actualizamos una categoría específica
  async update(id: number, dto: UpdateCategoryDto) {
    // Buscamos sin filtrar por activo para permitir reactivar categorías dadas de baja
    const categoria = await this.prisma.categoria.findUnique({
      where: { idCategoria: id },
    });

    if (!categoria) {
      throw new NotFoundException(`Categoría con id ${id} no encontrada`);
    }

    // Si se cambia el nombre, verificamos que no pertenezca a otra categoría
    if (dto.nombre) {
      const existe = await this.prisma.categoria.findFirst({
        where: {
          nombre: dto.nombre,
          NOT: {
            idCategoria: id,
          },
        },
      });

      if (existe) {
        throw new ConflictException('La categoría ya existe');
      }
    }

    try {
      return await this.prisma.categoria.update({
        where: { idCategoria: id },
        data: dto,
      });
    } catch (error) {
      // Solapamiento por carrera de concurrencia
      if (esErrorDuplicadoDePrisma(error)) {
        throw new ConflictException('La categoría ya existe');
      }
      throw error;
    }
  }

  // Eliminamos una categoría específica (borrado real con protección de integridad)
  async remove(id: number) {
    const categoria = await this.prisma.categoria.findUnique({
      where: { idCategoria: id },
    });

    if (!categoria) {
      throw new NotFoundException(`Categoría con id ${id} no encontrada`);
    }

    try {
      return await this.prisma.categoria.delete({
        where: { idCategoria: id },
      });
    } catch (error) {
      if (esErrorDeRestriccionDePrisma(error)) {
        throw new ConflictException(
          'No se puede eliminar: la categoría tiene registros asociados.',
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
