import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAjusteStockDto } from './dto/create-ajuste-stock.dto';
import { FindMovimientosDto } from './dto/find-movimientos.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { Prisma, TipoMovimientoStock } from '../generated/prisma/client';

const INCLUIR_MOVIMIENTO = {
  producto: true,
  usuario: {
    select: {
      idUsuario: true,
      nombre: true,
      apellido: true,
      username: true,
      rol: true,
    },
  },
  lote: true,
} as const;

@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService) {}

  // RF-26 / CU-38 / RN-02: productos activos con stock actual <= stock mínimo
  async findAlertasStockMinimo() {
    const productos = await this.prisma.producto.findMany({
      where: {
        activo: true,
        stockActual: { lte: this.prisma.producto.fields.stockMinimo },
      },
      include: { categoria: true },
      orderBy: [{ stockActual: 'asc' }, { codigoInterno: 'asc' }],
    });

    const items = productos.map((p) => ({
      ...p,
      faltante: p.stockMinimo - p.stockActual,
      sinStock: p.stockActual === 0,
    }));

    return {
      total: items.length,
      sinStock: items.filter((p) => p.sinStock).length,
      items,
    };
  }

  async ajustar(dto: CreateAjusteStockDto, usuario: AuthenticatedUser) {
    // RN-05: el motivo es obligatorio (defensa además de la validación del DTO)
    if (!dto.motivo?.trim()) {
      throw new BadRequestException('El motivo del ajuste es obligatorio.');
    }

    return this.prisma.$transaction(async (tx) => {
      const producto = await tx.producto.findUnique({
        where: { idProducto: dto.idProducto },
      });

      if (!producto) {
        throw new NotFoundException(
          `Producto con id ${dto.idProducto} no encontrado`,
        );
      }

      const lote = await tx.lote.findUnique({
        where: { idLote: dto.idLote },
      });

      if (!lote || lote.idProducto !== dto.idProducto) {
        throw new NotFoundException(
          `Lote con id ${dto.idLote} no encontrado para el producto ${dto.idProducto}`,
        );
      }

      const cantidadLoteNueva = lote.cantidad + dto.cantidad;
      if (cantidadLoteNueva < 0) {
        throw new ConflictException(
          `El ajuste dejaría el lote en ${cantidadLoteNueva} unidades. No puede ser negativo.`,
        );
      }

      const stockAnterior = producto.stockActual;
      const stockNuevo = stockAnterior + dto.cantidad;

      if (stockNuevo < 0) {
        throw new ConflictException(
          `El ajuste dejaría el stock en ${stockNuevo}. El stock no puede ser negativo.`,
        );
      }

      await tx.lote.update({
        where: { idLote: dto.idLote },
        data: { cantidad: cantidadLoteNueva },
      });

      await tx.producto.update({
        where: { idProducto: dto.idProducto },
        data: { stockActual: stockNuevo, fechaUltimaActualizacion: new Date() },
      });

      // RN-11: los ajustes manuales no llevan referencia asociada
      return tx.movimientoStock.create({
        data: {
          idProducto: dto.idProducto,
          idUsuario: usuario.idUsuario,
          idLote: dto.idLote,
          tipoOperacion: TipoMovimientoStock.AJUSTE,
          cantidad: dto.cantidad,
          stockAnterior,
          stockNuevo,
          motivo: dto.motivo.trim(),
          referenciaId: null,
          fechaHora: new Date(),
        },
        include: INCLUIR_MOVIMIENTO,
      });
    });
  }

  async findMovimientos(dto: FindMovimientosDto) {
    // Normalización defensiva: el pipe global devuelve valores sin transformar
    const idProducto = dto.idProducto ? Number(dto.idProducto) : undefined;
    const page = Math.max(1, Number(dto.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(dto.limit) || 25));

    const where: Prisma.MovimientoStockWhereInput = {};
    if (idProducto) where.idProducto = idProducto;
    if (dto.tipo) where.tipoOperacion = dto.tipo;
    if (dto.desde || dto.hasta) {
      where.fechaHora = {
        ...(dto.desde ? { gte: new Date(dto.desde) } : {}),
        ...(dto.hasta ? { lte: new Date(dto.hasta) } : {}),
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.movimientoStock.findMany({
        where,
        include: INCLUIR_MOVIMIENTO,
        orderBy: { fechaHora: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.movimientoStock.count({ where }),
    ]);

    return { items, total, page, limit };
  }
}
