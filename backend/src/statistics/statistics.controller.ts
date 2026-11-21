import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { StatisticsService } from './statistics.service';
import { QueryStatisticsDto } from './dto/statistics.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Controller('statistics')
@UseGuards(JwtAuthGuard)
export class StatisticsController {
  constructor(private readonly statisticsService: StatisticsService) {}

  @Roles('ADMINISTRADOR')
  @Get('top-products')
  getTopProducts(@Query() query: QueryStatisticsDto) {
    return this.statisticsService.topProductos(query);
  }

  @Roles('ADMINISTRADOR')
  @Get('billing')
  getBilling(@Query() query: QueryStatisticsDto) {
    return this.statisticsService.facturacionPorPeriodo(query);
  }

  @Roles('ADMINISTRADOR')
  @Get('top-clients')
  getTopClients(@Query() query: QueryStatisticsDto) {
    return this.statisticsService.rankingClientes(query);
  }
}