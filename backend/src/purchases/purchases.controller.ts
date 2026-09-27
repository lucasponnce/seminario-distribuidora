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
import { PurchasesService } from './purchases.service';
import { CreatePurchaseDto } from './dto/create-purchase.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { Rol } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard)
@Controller('purchases')
export class PurchasesController {
  constructor(private readonly purchasesService: PurchasesService) {}

  // RFQ-12: sólo el encargado de stock registra compras
  @UseGuards(RolesGuard)
  @Roles(Rol.ENCARGADO_STOCK)
  @Post()
  create(@Body() dto: CreatePurchaseDto, @CurrentUser() usuario: AuthenticatedUser) {
    return this.purchasesService.create(dto, usuario);
  }

  // RFQ-15: administrador y encargado de stock consultan compras
  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_STOCK)
  @Get()
  findAll() {
    return this.purchasesService.findAll();
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_STOCK)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.purchasesService.findOne(id);
  }

  // RFQ-17 / RFQ-18: al confirmar se actualiza el stock y se registran los movimientos
  @UseGuards(RolesGuard)
  @Roles(Rol.ENCARGADO_STOCK)
  @Patch(':id/confirmar')
  confirmar(@Param('id', ParseIntPipe) id: number, @CurrentUser() usuario: AuthenticatedUser) {
    return this.purchasesService.confirmar(id, usuario);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ENCARGADO_STOCK)
  @Patch(':id/cancelar')
  cancelar(@Param('id', ParseIntPipe) id: number) {
    return this.purchasesService.cancelar(id);
  }
}
