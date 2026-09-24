import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateLoteDto } from './dto/create-lote.dto';
import { UpdateLoteDto } from './dto/update-lote.dto';

@Injectable()
export class LotesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateLoteDto) {
    const producto = await this.prisma.producto.findUnique({
      where: { idProducto: dto.idProducto },
    });

    if (!producto) {
      throw new NotFoundException('El producto no existe');
    }

    await this.verificarLoteNoDuplicado(dto.idProducto, dto.numeroLote);

    try {
      return await this.prisma.lote.create({
        data: {
          ...dto,
          fechaVencimiento: new Date(dto.fechaVencimiento),
        },
      });
    } catch (error) {
      if (esErrorDuplicadoDePrisma(error)) {
        throw new ConflictException(
          'El número de lote ya existe para este producto',
        );
      }
      throw error;
    }
  }

  async findAll() {
    return this.prisma.lote.findMany({
      include: { producto: true },
      orderBy: { idLote: 'asc' },
    });
  }

  async findOne(id: number) {
    const lote = await this.prisma.lote.findUnique({
      where: { idLote: id, activo: true },
      include: { producto: true },
    });

    if (!lote) {
      throw new NotFoundException(`Lote con id ${id} no encontrado`);
    }

    return lote;
  }

  async update(id: number, dto: UpdateLoteDto) {
    const lote = await this.prisma.lote.findUnique({
      where: { idLote: id },
    });

    if (!lote) {
      throw new NotFoundException(`Lote con id ${id} no encontrado`);
    }

    if (dto.idProducto) {
      const producto = await this.prisma.producto.findUnique({
        where: { idProducto: dto.idProducto },
      });

      if (!producto) {
        throw new NotFoundException('El producto no existe');
      }
    }

    if (dto.numeroLote) {
      await this.verificarLoteNoDuplicado(
        dto.idProducto ?? lote.idProducto,
        dto.numeroLote,
        id,
      );
    }

    try {
      return await this.prisma.lote.update({
        where: { idLote: id },
        data: {
          ...dto,
          ...(dto.fechaVencimiento
            ? { fechaVencimiento: new Date(dto.fechaVencimiento) }
            : {}),
        },
      });
    } catch (error) {
      if (esErrorDuplicadoDePrisma(error)) {
        throw new ConflictException(
          'El número de lote ya existe para este producto',
        );
      }
      throw error;
    }
  }

  async remove(id: number) {
    const lote = await this.prisma.lote.findUnique({
      where: { idLote: id },
    });

    if (!lote) {
      throw new NotFoundException(`Lote con id ${id} no encontrado`);
    }

    try {
      return await this.prisma.lote.delete({
        where: { idLote: id },
      });
    } catch (error) {
      if (esErrorDeRestriccionDePrisma(error)) {
        throw new ConflictException(
          'No se puede eliminar: el lote tiene ventas asociadas.',
        );
      }
      throw error;
    }
  }

  private async verificarLoteNoDuplicado(
    idProducto: number,
    numeroLote: string,
    idLoteExcluido?: number,
  ) {
    const existe = await this.prisma.lote.findFirst({
      where: {
        idProducto,
        numeroLote,
        ...(idLoteExcluido ? { NOT: { idLote: idLoteExcluido } } : {}),
      },
    });

    if (existe) {
      throw new ConflictException(
        'El número de lote ya existe para este producto',
      );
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