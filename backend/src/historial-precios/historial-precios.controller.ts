import {
  Controller,
  Get,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { HistorialPreciosService } from './historial-precios.service';
import { FindHistorialPreciosDto } from './dto/find-historial-precios.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { Rol } from '../generated/prisma/client';

// RF-38 / RN-06: consulta de la trazabilidad de cambios de precios.
// Solo el administrador gestiona productos y sus precios.
@UseGuards(JwtAuthGuard)
@Controller('historial-precios')
export class HistorialPreciosController {
  constructor(private readonly historialPreciosService: HistorialPreciosService) {}

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  @Get()
  findAll(@Query() dto: FindHistorialPreciosDto) {
    return this.historialPreciosService.findAll(dto);
  }
}