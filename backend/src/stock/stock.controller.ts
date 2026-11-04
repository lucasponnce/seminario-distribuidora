import { Body, Controller, Get, Post, Query, UseGuards, UsePipes, ValidationPipe } from '@nestjs/common';
import { StockService } from './stock.service';
import { CreateAjusteStockDto } from './dto/create-ajuste-stock.dto';
import { FindMovimientosDto } from './dto/find-movimientos.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { Rol } from '../generated/prisma/client';

@UseGuards(JwtAuthGuard)
@Controller('stock')
export class StockController {
  constructor(private readonly stockService: StockService) {}

  // RF-24 / CU-37: sólo el encargado de stock realiza ajustes
  @UseGuards(RolesGuard)
  @Roles(Rol.ENCARGADO_STOCK)
  @Post('ajustes')
  ajustar(
    @Body() dto: CreateAjusteStockDto,
    @CurrentUser() usuario: AuthenticatedUser,
  ) {
    return this.stockService.ajustar(dto, usuario);
  }

  // RF-25 / CU-40: historial de movimientos de stock (filtros + paginación)
  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_STOCK)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  @Get('movimientos')
  findMovimientos(@Query() dto: FindMovimientosDto) {
    return this.stockService.findMovimientos(dto);
  }

  // RF-26 / CU-38: alertas de stock mínimo alcanzado
  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_STOCK)
  @Get('alertas/stock-minimo')
  findAlertasStockMinimo() {
    return this.stockService.findAlertasStockMinimo();
  }
}
