import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ProductsService } from './products.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { Rol } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard)
@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR)
  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR, Rol.ENCARGADO_STOCK)
  @Get()
  findAll() {
    return this.productsService.findAll();
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR, Rol.ENCARGADO_STOCK)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.productsService.findOne(id);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR)
  @Patch(':id')
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
    @CurrentUser() usuario: AuthenticatedUser,
  ) {
    return this.productsService.update(id, dto, usuario);
  }
}
