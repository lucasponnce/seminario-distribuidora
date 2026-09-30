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

    // La baja es lógica: solo se valida cuando la intención explícita es pasar de
    // activa a inactiva. Editar otros campos de una categoría con productos activos
    // no debe disparar este bloqueo.
    const esBajaLogica = dto.activo === false && categoria.activo === true;
    if (esBajaLogica) {
      const productosActivos = await this.prisma.producto.count({
        where: { idCategoria: id, activo: true },
      });

      if (productosActivos > 0) {
        throw new ConflictException(
          `No se puede dar de baja: la categoría tiene ${productosActivos} producto(s) activo(s) asociado(s).`,
        );
      }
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
}

function esErrorDuplicadoDePrisma(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}
