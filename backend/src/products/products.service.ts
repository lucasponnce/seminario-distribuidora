import { ConflictException, Injectable, NotFoundException, } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

@Injectable()
export class ProductsService {
    constructor(private readonly prisma: PrismaService) {}

    // Creamos el producto
    async create(dto: CreateProductDto) {
        // Verificamos que exista la categoría
        const categoria = await this.prisma.categoria.findUnique({
            where: { idCategoria: dto.idCategoria },
        });

        if (!categoria) {
            throw new NotFoundException('La categoría no existe');
        }

        // Verificamos códigos repetidos
        const existe = await this.prisma.producto.findFirst({
            where: {
                OR: [
                    { codigoInterno: dto.codigoInterno },
                    ...(dto.codigoBarras ? [{ codigoBarras: dto.codigoBarras }] : []),
                ],
            },
        });

        if (existe) {
            throw new ConflictException('El código interno o código de barras ya está en uso');
        }

        return this.prisma.producto.create({ data: dto });
    }

    // Buscamos todos los productos
    async findAll() {
        return this.prisma.producto.findMany({
            where: { activo: true },
            include: { categoria: true },
        });
    }

    // Buscamos producto por id
    async findOne(id: number) {
        const producto = await this.prisma.producto.findUnique({
            where: { idProducto: id, activo: true },
            include: { categoria: true },
        });

        if (!producto) {
            throw new NotFoundException(`Producto con id ${id} no encontrado`);
        }

        return producto;
    }

    // Actualizamos un producto
    async update(id: number, dto: UpdateProductDto) {
        await this.findOne(id);

        if (dto.idCategoria) {
            const categoria = await this.prisma.categoria.findUnique({
                where: { idCategoria: dto.idCategoria },
            });

            if (!categoria) {
                throw new NotFoundException('La categoría no existe');
            }
        }

        return this.prisma.producto.update({
            where: { idProducto: id },
            data: dto,
        });
    }

    // Eliminamos un producto (baja lógica)
    async remove(id: number) {
        const producto = await this.prisma.producto.findUnique({
            where: { idProducto: id },
        });

        if (!producto) {
            throw new NotFoundException(`Producto con id ${id} no encontrado`);
        }

        return this.prisma.producto.update({
            where: { idProducto: id },
            data: { activo: false },
        });
    }
}