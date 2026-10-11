import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateAjusteStockDto } from './dto/create-ajuste-stock.dto';
import { AuthenticatedUser } from '../auth/jwt.strategy';
import { TipoMovimientoStock } from '../generated/prisma/client';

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

      const stockAnterior = producto.stockActual;
      const stockNuevo = stockAnterior + dto.cantidad;

      if (stockNuevo < 0) {
        throw new ConflictException(
          `El ajuste dejaría el stock en ${stockNuevo}. El stock no puede ser negativo.`,
        );
      }

      await tx.producto.update({
        where: { idProducto: dto.idProducto },
        data: { stockActual: stockNuevo, fechaUltimaActualizacion: new Date() },
      });

      // RN-11: los ajustes manuales no llevan referencia asociada
      return tx.movimientoStock.create({
        data: {
          idProducto: dto.idProducto,
          idUsuario: usuario.idUsuario,
          tipoOperacion: TipoMovimientoStock.AJUSTE,
          cantidad: dto.cantidad,
          stockAnterior,
          stockNuevo,
          motivo: dto.motivo.trim(),
          referenciaId: null,
        },
        include: INCLUIR_MOVIMIENTO,
      });
    });
  }

  async findMovimientos() {
    return this.prisma.movimientoStock.findMany({
      include: INCLUIR_MOVIMIENTO,
      orderBy: { fechaHora: 'desc' },
    });
  }
}
