import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateClientDto } from './dto/create-client.dto';
import { UpdateClientDto } from './dto/update-client.dto';

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  // Creamos el cliente
  async create(dto: CreateClientDto) {
    // Verificamos primero que el CUIT no esté registrado
    const existe = await this.prisma.cliente.findUnique({
      where: { cuit: dto.cuit },
    });

    if (existe) {
      throw new ConflictException('El CUIT ya está registrado');
    }

    try {
      return await this.prisma.cliente.create({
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

  // Buscamos a todos los clientes
  async findAll() {
    return this.prisma.cliente.findMany({
      orderBy: { idCliente: 'asc' },
    });
  }

  // Buscamos un cliente por id
  async findOne(id: number) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { idCliente: id, activo: true },
    });

    if (!cliente) {
      throw new NotFoundException(`Cliente con id ${id} no encontrado`);
    }

    return cliente;
  }

  // Actualizamos un cliente
  async update(id: number, dto: UpdateClientDto) {
    // Buscamos sin filtrar por activo para permitir reactivar clientes dados de baja
    const cliente = await this.prisma.cliente.findUnique({
      where: { idCliente: id },
    });

    if (!cliente) {
      throw new NotFoundException(`Cliente con id ${id} no encontrado`);
    }

    // Si se cambia el CUIT, verificamos que no pertenezca a otro cliente
    if (dto.cuit) {
      const existe = await this.prisma.cliente.findFirst({
        where: {
          cuit: dto.cuit,
          NOT: {
            idCliente: id,
          },
        },
      });

      if (existe) {
        throw new ConflictException('El CUIT ya está registrado');
      }
    }

    try {
      return await this.prisma.cliente.update({
        where: { idCliente: id },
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

  // Eliminamos un cliente (borrado real con protección de integridad)
  async remove(id: number) {
    const cliente = await this.prisma.cliente.findUnique({
      where: { idCliente: id },
    });

    if (!cliente) {
      throw new NotFoundException(`Cliente con id ${id} no encontrado`);
    }

    try {
      return await this.prisma.cliente.delete({
        where: { idCliente: id },
      });
    } catch (error) {
      if (esErrorDeRestriccionDePrisma(error)) {
        throw new ConflictException(
          'No se puede eliminar: el cliente tiene ventas asociadas.',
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
