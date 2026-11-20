import {
  Controller,
  Get,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ReportsService } from './reports.service';
import { FindReportesDto } from './dto/find-reportes.dto';
import { FindMovimientosDto } from '../stock/dto/find-movimientos.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '../generated/prisma/client';

// RF-35 / CU-24: reportes de compras, ventas y stock (solo administrador).
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  @Get('compras')
  compras(@Query() dto: FindReportesDto) {
    return this.reportsService.comprasPorPeriodo(dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  @Get('ventas')
  ventas(@Query() dto: FindReportesDto) {
    return this.reportsService.ventasPorPeriodo(dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR)
  @Get('stock/minimo')
  stockMinimo() {
    return this.reportsService.stockMinimo();
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR)
  @Get('stock/sin-stock')
  stockSinStock() {
    return this.reportsService.stockSinStock();
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  @Get('stock/movimientos')
  stockMovimientos(@Query() dto: FindMovimientosDto) {
    return this.reportsService.stockMovimientos(dto);
  }
}