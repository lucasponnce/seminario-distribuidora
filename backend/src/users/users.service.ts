import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // Creamos un usuario
  async create(dto: CreateUserDto) {
    // Acá verificamos que el email y el username no estén en uso
    const existe = await this.prisma.usuario.findFirst({
      where: {
        OR: [{ email: dto.email }, { username: dto.username }],
      },
    });

    // Lanzamos error por si ya existe alguno o los dos
    if (existe) {
      throw new ConflictException('El email o username ya está en uso');
    }

    // Hasheamos la contraseña antes de guardarla
    const hash = await bcrypt.hash(dto.password, 10);

    try {
      return await this.prisma.usuario.create({
        data: {
          ...dto,
          password: hash,
        },
        // No hay que devolver la contraseña
        select: {
          idUsuario: true,
          nombre: true,
          apellido: true,
          email: true,
          username: true,
          rol: true,
          activo: true,
          fechaAlta: true,
        },
      });
    } catch (error) {
      // Solapamiento por carrera de concurrencia
      if (esErrorDuplicadoDePrisma(error)) {
        throw new ConflictException('El email o username ya está en uso');
      }
      throw error;
    }
  }

  // Buscamos todos los usuarios
  async findAll() {
    return this.prisma.usuario.findMany({
      orderBy: { idUsuario: 'asc' },
      select: {
        idUsuario: true,
        nombre: true,
        apellido: true,
        email: true,
        username: true,
        rol: true,
        activo: true,
        fechaAlta: true,
      },
    });
  }

  // Buscamos un usuario por id
  async findOne(id: number) {
    const usuario = await this.prisma.usuario.findUnique({
      where: { idUsuario: id, activo: true },
      select: {
        idUsuario: true,
        nombre: true,
        apellido: true,
        email: true,
        username: true,
        rol: true,
        activo: true,
        fechaAlta: true,
      },
    });

    // Si no existe un usuario con ese id, avisamos
    if (!usuario) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }

    return usuario;
  }

  // Actualizamos los datos de un usuario
  async update(id: number, dto: UpdateUserDto) {
    // Buscamos sin filtrar por activo para permitir reactivar usuarios dados de baja
    const usuario = await this.prisma.usuario.findUnique({
      where: { idUsuario: id },
    });

    if (!usuario) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }

    // Si se cambia el email o el username, verificamos que no estén en uso por otro usuario
    if (dto.email || dto.username) {
      const existe = await this.prisma.usuario.findFirst({
        where: {
          OR: [
            ...(dto.email ? [{ email: dto.email }] : []),
            ...(dto.username ? [{ username: dto.username }] : []),
          ],
          NOT: {
            idUsuario: id,
          },
        },
      });

      if (existe) {
        throw new ConflictException('El email o username ya está en uso');
      }
    }

    // Si se actualiza la contraseña, volvemos a hashearla
    if (dto.password) {
      dto.password = await bcrypt.hash(dto.password, 10);
    }

    try {
      return await this.prisma.usuario.update({
        where: { idUsuario: id },
        data: dto,
        select: {
          idUsuario: true,
          nombre: true,
          apellido: true,
          email: true,
          username: true,
          rol: true,
          activo: true,
          fechaAlta: true,
        },
      });
    } catch (error) {
      // Solapamiento por carrera de concurrencia
      if (esErrorDuplicadoDePrisma(error)) {
        throw new ConflictException('El email o username ya está en uso');
      }
      throw error;
    }
  }

  // Eliminamos un usuario por id (borrado real con protección de integridad)
  async remove(id: number) {
    // Verificamos que exista
    const usuario = await this.prisma.usuario.findUnique({
      where: { idUsuario: id },
    });

    if (!usuario) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }

    try {
      return await this.prisma.usuario.delete({
        where: { idUsuario: id },
      });
    } catch (error) {
      if (esErrorDeRestriccionDePrisma(error)) {
        throw new ConflictException(
          'No se puede eliminar: el usuario tiene registros asociados.',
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
