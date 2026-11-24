import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { StatisticsService } from './statistics.service';
import { QueryStatisticsDto } from './dto/statistics.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '../generated/prisma/client';

@Controller('statistics')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Rol.ADMINISTRADOR)
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Get('top-products')
  getTopProducts(@Query() query: QueryStatisticsDto) {
    return this.statisticsService.topProductos(query);
  }

  @Get('billing')
  getBilling(@Query() query: QueryStatisticsDto) {
    return this.statisticsService.facturacionPorPeriodo(query);
  }

  @Get('top-clients')
  getTopClients(@Query() query: QueryStatisticsDto) {
    return this.statisticsService.rankingClientes(query);
  }
}