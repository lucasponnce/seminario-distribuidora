import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Rol } from '../generated/prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // Creamos un usuario
  async create(dto: CreateUserDto) {
    // El Encargado de Stock requiere teléfono (notificaciones WhatsApp)
    if (dto.rol === Rol.ENCARGADO_STOCK && !dto.telefono?.trim()) {
      throw new BadRequestException('El teléfono es obligatorio para el Encargado de Stock.');
    }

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
          telefono: true,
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
        telefono: true,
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
        telefono: true,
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
  async update(id: number, dto: UpdateUserDto, idUsuarioActual?: number) {
    // Buscamos sin filtrar por activo para permitir reactivar usuarios dados de baja
    const usuario = await this.prisma.usuario.findUnique({
      where: { idUsuario: id },
    });

    if (!usuario) {
      throw new NotFoundException(`Usuario con id ${id} no encontrado`);
    }

    // La baja es lógica: solo se valida cuando la intención explícita es pasar de
    // activo a inactivo. Editar el email o el teléfono de un administrador no
    // debe disparar estos bloqueos.
    const esBajaLogica = dto.activo === false && usuario.activo === true;
    if (esBajaLogica) {
      // Un usuario no puede darse de baja a sí mismo
      if (idUsuarioActual === id) {
        throw new ConflictException('No podés desactivar tu propio usuario.');
      }

      // No se puede dejar el sistema sin ningún administrador activo
      if (usuario.rol === Rol.ADMINISTRADOR) {
        const administradoresActivos = await this.prisma.usuario.count({
          where: { rol: Rol.ADMINISTRADOR, activo: true },
        });

        if (administradoresActivos <= 1) {
          throw new ConflictException(
            'No se puede desactivar: es el último administrador activo del sistema.',
          );
        }
      }
    }

    // Validación de teléfono para Encargado de Stock (alta o modificación)
    const usuarioActual = await this.prisma.usuario.findUnique({
      where: { idUsuario: id },
    });
    const rolFinal = dto.rol ?? usuarioActual?.rol;
    const telefonoFinal =
      dto.telefono !== undefined ? dto.telefono : usuarioActual?.telefono;
    if (rolFinal === Rol.ENCARGADO_STOCK && !telefonoFinal?.trim()) {
      throw new BadRequestException('El teléfono es obligatorio para el Encargado de Stock.');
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
          telefono: true,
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
}

function esErrorDuplicadoDePrisma(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2002'
  );
}
