import { ConflictException, Injectable, NotFoundException, } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProviderDto } from './dto/create-provider.dto';
import { UpdateProviderDto } from './dto/update-provider.dto';

@Injectable()
export class ProvidersService {
    constructor(private readonly prisma: PrismaService) {}

    // Creamos el proveedor
    async create(dto: CreateProviderDto) {
        // Verificamos primero que el CUIT no esté registrado
        const existe = await this.prisma.proveedor.findUnique({
            where: { cuit: dto.cuit },
        });

        if (existe) {
            throw new ConflictException('El CUIT ya está registrado');
        }

        return this.prisma.proveedor.create({
            data: dto,
        });
    }

    // Buscamos a todos los proveedores
    async findAll() {
        return this.prisma.proveedor.findMany({
            where: { activo: true },
        });
    }

    // Buscamos un proveedor por id
    async findOne(id: number) {
        const proveedor = await this.prisma.proveedor.findUnique({
            where: { idProveedor: id, activo: true },
        });

        if (!proveedor) {
            throw new NotFoundException(`Proveedor con id ${id} no encontrado`);
        }

        return proveedor;
    }

    // Actualizamos un proveedor
    async update(id: number, dto: UpdateProviderDto) {
        await this.findOne(id);

        // Si se cambia el CUIT, verificamos que no pertenezca a otro proveedor
        if (dto.cuit) {
            const existe = await this.prisma.proveedor.findFirst({
                where: {
                    cuit: dto.cuit,
                    NOT: {
                        idProveedor: id,
                    },
                },
            });

            if (existe) {
                throw new ConflictException('El CUIT ya está registrado');
            }
        }

        return this.prisma.proveedor.update({
            where: { idProveedor: id },
            data: dto,
        });
    }

    // Eliminamos un proveedor (baja lógica)
    async remove(id: number) {
        const proveedor = await this.prisma.proveedor.findUnique({
            where: { idProveedor: id },
        });

        if (!proveedor) {
            throw new NotFoundException(`Proveedor con id ${id} no encontrado`);
        }

        return this.prisma.proveedor.update({
            where: { idProveedor: id },
            data: { activo: false },
        });
    }
}
