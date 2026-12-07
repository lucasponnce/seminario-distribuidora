import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { ReturnsService } from './returns.service';
import { CreateReturnDto } from './dto/create-return.dto';
import { UpdateReturnDto } from './dto/update-return.dto';
import { ReviewReturnDto } from './dto/review-return.dto';
import { FindReturnsDto } from './dto/find-returns.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../auth/jwt.strategy';
import { Rol } from '../generated/prisma/client';


//La devolución #16 del seed está en estado PENDIENTE.
//Pertenece a la venta 762 y pide devolver 3 unidades del producto 19 (PROD-019).
//El/ producto 19 no tiene ningún lote cargado en seed.sql: no hay lotes vigentes, ni vencidos, ni con cantidad 0.
//La venta 762 tampoco tiene un DetalleVentaLote para ese producto, así que no hay “lote original” al que devolver la mercadería.
//Al aceptar la devolución, reingresarAlStock busca:
//1. el lote original de la venta, y
//2. como fallback, el primer lote activo y no vencido del producto.
//Las dos búsquedas devuelven vacío, entonces lanza:
//No hay lotes activos y vigentes para el producto 19.
//Como todo corre dentro de una transacción, el error hace rollback y la devolución sigue PENDIENTE. No se modifica stock ni se crea movimiento.
//Rechazarla sí funciona, porque el rechazo no necesita lote: sólo actualiza el resultado de la revisión; no toca el stock ni crea movimientos.
//En resumen: el Excel vendió un producto que nunca tuvo lote, y el sistema no puede reingresar stock a un lote que no existe.

@UseGuards(JwtAuthGuard)
@Controller('returns')
export class ReturnsController {
  constructor(private readonly returnsService: ReturnsService) {}

  // RF-34 / CU-46: sólo el encargado de devolución registra devoluciones
  @UseGuards(RolesGuard)
  @Roles(Rol.ENCARGADO_DEVOLUCION)
  @Post()
  create(
    @Body() dto: CreateReturnDto,
    @CurrentUser() usuario: AuthenticatedUser,
  ) {
    return this.returnsService.create(dto, usuario);
  }

  // RF-36 / CU-48: administrador y encargado de devolución consultan devoluciones
  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_DEVOLUCION)
  @UsePipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  )
  @Get()
  findAll(@Query() dto: FindReturnsDto) {
    return this.returnsService.findAll(dto);
  }

  @UseGuards(RolesGuard)
  @Roles(Rol.ADMINISTRADOR, Rol.ENCARGADO_DEVOLUCION)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.returnsService.findOne(id);
  }

  // RF-34 / CU-47: modificar una devolución pendiente
  @UseGuards(RolesGuard)
  @Roles(Rol.ENCARGADO_DEVOLUCION)
  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateReturnDto) {
    return this.returnsService.update(id, dto);
  }

  // RF-35 / RF-37 / CU-49: registrar el resultado de la revisión
  @UseGuards(RolesGuard)
  @Roles(Rol.ENCARGADO_DEVOLUCION)
  @Patch(':id/revision')
  revisar(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: ReviewReturnDto,
    @CurrentUser() usuario: AuthenticatedUser,
  ) {
    return this.returnsService.revisar(id, dto, usuario);
  }
}
