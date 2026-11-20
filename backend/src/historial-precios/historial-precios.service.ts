import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../generated/prisma/client';
import { FindHistorialPreciosDto } from './dto/find-historial-precios.dto';

const INCLUIR_HISTORIAL = {
  producto: { select: { idProducto: true, codigoInterno: true, descripcion: true } },
  usuario: { select: { idUsuario: true, nombre: true, apellido: true, username: true, rol: true } },
} as const;

interface RegistrarCambioPrecioParams {
  idProducto: number;
  idUsuario: number;
  precioCostoAnterior: number;
  precioCostoNuevo: number;
  precioVentaAnterior: number;
  precioVentaNuevo: number;
  precioMayoristaAnterior: number;
  precioMayoristaNuevo: number;
}

@Injectable()
export class HistorialPreciosService {
  constructor(private readonly prisma: PrismaService) {}

  // RF-38 / RN-06: registro automático al modificar precios.
  // Se ejecuta dentro de la transacción de actualización del producto.
  async registrar(
    tx: Prisma.TransactionClient,
    data: RegistrarCambioPrecioParams,
  ) {
    return tx.historialPrecio.create({
      data: {
        idProducto: data.idProducto,
        idUsuario: data.idUsuario,
        fechaHora: new Date(),
        precioCostoAnterior: new Prisma.Decimal(data.precioCostoAnterior),
        precioCostoNuevo: new Prisma.Decimal(data.precioCostoNuevo),
        precioVentaAnterior: new Prisma.Decimal(data.precioVentaAnterior),
        precioVentaNuevo: new Prisma.Decimal(data.precioVentaNuevo),
        precioMayoristaAnterior: new Prisma.Decimal(data.precioMayoristaAnterior),
        precioMayoristaNuevo: new Prisma.Decimal(data.precioMayoristaNuevo),
      },
    });
  }

  // Consulta del historial de precios (trazabilidad).
  async findAll(dto: FindHistorialPreciosDto) {
    const idProducto = dto.idProducto ? Number(dto.idProducto) : undefined;
    const page = Math.max(1, Number(dto.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(dto.limit) || 25));

    const where: Prisma.HistorialPrecioWhereInput = {};
    if (idProducto) where.idProducto = idProducto;
    if (dto.desde || dto.hasta) {
      where.fechaHora = {
        ...(dto.desde ? { gte: new Date(dto.desde) } : {}),
        ...(dto.hasta ? { lte: new Date(dto.hasta) } : {}),
      };
    }

    const [items, total] = await Promise.all([
      this.prisma.historialPrecio.findMany({
        where,
        include: INCLUIR_HISTORIAL,
        orderBy: { fechaHora: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.prisma.historialPrecio.count({ where }),
    ]);

    return { items, total, page, limit };
  }
}