import { ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";

@Injectable()
export class CategoriesService {
    constructor(private readonly prisma: PrismaService) {}

    // Creamos la categoría
    async create(dto: CreateCategoryDto) {
        // Primero verificamos si ya existe
        const existe = await this.prisma.categoria.findFirst({
            where: { nombre: dto.nombre },
        });

        // Si existe, lanzamos error
        if (existe) {
            throw new ConflictException('La categoría ya existe');
        }

        return this.prisma.categoria.create({
            data: dto,
        });
    }

    // Buscamos todas
    async findAll() {
        return this.prisma.categoria.findMany();
    }

    // Buscamos por id
    async findOne(id: number) {
        const categoria = await this.prisma.categoria.findUnique({
            where: { idCategoria: id },
        });

        // Si no existe, lanzamos error
        if (!categoria) {
            throw new NotFoundException(`Categoría con id ${id} no encontrada`);
        }

        return categoria;
    }

    // Actualizamos una categoría específica
    async update(id: number, dto: UpdateCategoryDto) {
        await this.findOne(id);

        return this.prisma.categoria.update({
            where: { idCategoria: id },
            data: dto,
        });
    }

    // Eliminamos una categoría específica
    async remove(id: number) {
        await this.findOne(id);

        return this.prisma.categoria.delete({
            where: { idCategoria: id },
        });
    }
}