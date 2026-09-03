import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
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
                OR: [
                    { email: dto.email },
                    { username: dto.username },
                ],
            },
        });

        // Lanzamos error por si ya existe alguno o los dos
        if (existe) {
            throw new ConflictException('El email o username ya está en uso');
        }

        // Hasheamos la contraseña antes de guardarla
        const hash = await bcrypt.hash(dto.password, 10);

        return this.prisma.usuario.create({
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
    }

    // Buscamos todos los usuarios
    async findAll() {
        return this.prisma.usuario.findMany({
            where: { activo: true },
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
        // Verificamos que exista
        await this.findOne(id);

        // Si se actualiza la contraseña, volvemos a hashearla
        if (dto.password) {
            dto.password = await bcrypt.hash(dto.password, 10);
        }

        return this.prisma.usuario.update({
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
    }

    // Eliminamos un usuario por id (baja lógica)
    async remove(id: number) {
        // Verificamos que exista
        const usuario = await this.prisma.usuario.findUnique({
            where: { idUsuario: id },
        });

        if (!usuario) {
            throw new NotFoundException(`Usuario con id ${id} no encontrado`);
        }

        return this.prisma.usuario.update({
            where: { idUsuario: id },
            data: { activo: false },
        });
    }
}