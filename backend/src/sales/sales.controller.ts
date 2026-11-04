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
import { SalesService } from './sales.service';
import { CreateSaleDto } from './dto/create-sale.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { Rol } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard)
@Controller('sales')
export class SalesController {
  constructor(private readonly salesService: SalesService) {}

  // RF-19: sólo el vendedor registra ventas
  @UseGuards(RolesGuard)
  @Roles(Rol.VENDEDOR)
  @Post()
  create(
    @Body() dto: CreateSaleDto,
    @CurrentUser() usuario: AuthenticatedUser,
  ) {
    return this.salesService.create(dto, usuario);
  }

  // RF-20: administrador, vendedor y encargado de stock consultan ventas
  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR, Rol.ENCARGADO_STOCK, Rol.ENCARGADO_DEVOLUCION)
  @Get()
  findAll() {
    return this.salesService.findAll();
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.VENDEDOR, Rol.ENCARGADO_STOCK, Rol.ENCARGADO_DEVOLUCION)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.salesService.findOne(id);
  }

  // RF-21 / RF-22 / RF-23: al confirmar se valida stock, se actualiza y se registran los movimientos
  @UseGuards(RolesGuard)
  @Roles(Rol.VENDEDOR)
  @Patch(':id/confirmar')
  confirmar(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() usuario: AuthenticatedUser,
  ) {
    return this.salesService.confirmar(id, usuario);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.VENDEDOR)
  @Patch(':id/cancelar')
  cancelar(@Param('id', ParseIntPipe) id: number) {
    return this.salesService.cancelar(id);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.VENDEDOR)
  @Patch(':id/entregar')
  entregar(@Param('id', ParseIntPipe) id: number) {
    return this.salesService.entregar(id);
  }
}
