import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { Rol } from '../generated/prisma/client';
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
  async update(id: number, dto: UpdateClientDto, usuario: AuthenticatedUser) {
    // El vendedor puede editar los datos, pero la baja/reactivación es solo del administrador (CU-20)
    if (dto.activo !== undefined && usuario.rol !== Rol.ADMINISTRADOR) {
      throw new ForbiddenException(
        'Solo el administrador puede activar o desactivar clientes.',
      );
    }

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
}

function esErrorDuplicadoDePrisma(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}
