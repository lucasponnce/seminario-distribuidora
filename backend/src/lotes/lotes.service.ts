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
          idProducto: dto.idProducto,
          numeroLote: dto.numeroLote,
          cantidad: 0,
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

    const esBajaLogica = dto.activo === false && lote.activo === true;
    if (esBajaLogica && lote.cantidad > 0) {
      throw new ConflictException(
        `No se puede dar de baja: el lote todavía tiene ${lote.cantidad} unidad(es) en depósito. Ajustá el stock del lote a 0 antes de darlo de baja.`,
      );
    }

    if (dto.numeroLote) {
      await this.verificarLoteNoDuplicado(lote.idProducto, dto.numeroLote, id);
    }

    try {
      return await this.prisma.lote.update({
        where: { idLote: id },
        data: {
          ...(dto.numeroLote !== undefined
            ? { numeroLote: dto.numeroLote }
            : {}),
          ...(dto.fechaVencimiento !== undefined
            ? { fechaVencimiento: new Date(dto.fechaVencimiento) }
            : {}),
          ...(dto.activo !== undefined ? { activo: dto.activo } : {}),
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